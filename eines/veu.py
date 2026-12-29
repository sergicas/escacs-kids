#!/usr/bin/env python3
"""Grava totes les frases de l'app a veu/ amb la veu catalana «Elia» (Matxa, projecte Aina).

  python3 eines/veu.py            grava només les frases noves o canviades
  python3 eines/veu.py --tot      ho torna a gravar tot

LLICÈNCIA: les veus de Matxa són lliures només per a ús NO comercial. Abans de vendre
l'app o una versió prèmium cal llicenciar la veu amb la locutora (contactes a
https://huggingface.co/projecte-aina/matxa-tts-cat-multiaccent) o gravar-ho amb una altra.

Cal: node, espeak-ng, ffmpeg, onnxruntime, soundfile i el model a ~/.local/share/matxa.
"""
import json
import os
import re
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor

import numpy as np
import onnxruntime
import soundfile as sf

ARREL = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VEU = os.path.join(ARREL, "veu")
MODEL = os.path.expanduser("~/.local/share/matxa/matxa_multiaccent_wavenext_e2e.onnx")
LOCUTORA, PARLAR = 3, "ca"      # Elia, català central
RITME, VIVESA = 1.2, 0.35       # ritme més gran = més a poc a poc; menys vivesa = dicció més neta
PAUSA = 0.45                    # segons entre frases
SR = 22050

# Mateixa taula de símbols que el model (text/symbols.py de Matxa)
SIMBOLS = (["_"] + list(';:,.!?¡¿—…"«»“” ')
           + list("ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz")
           + list("ɑɐɒæɓʙβɔɕçɗɖðʤəɘɚɛɜɝɞɟʄɡɠɢʛɦɧħɥʜɨɪʝɭɬɫɮʟɱɯɰŋɳɲɴøɵɸθœɶʘɹɺɾɻʀʁɽʂʃʈʧʉʊʋⱱʌɣɤʍχʎʏʑʐʒʔʡʕʢǀǁǂǃˈˌːˑʼʴʰʱʲʷˠˤ˞↓↑→↗↘'̩'ᵻ"))
ID = {s: i for i, s in enumerate(SIMBOLS)}

# Com cal dir el que l'app escriu amb xifres, lletres soltes o caselles
DICCIO = [
    # Lletres i caselles: amb article i entre comes, que soles queden empassades
    (r"^Escac i mat! Felicitats", "Escac i mat, felicitats"), (r"^Hola campions", "Hola, campions"),
    (r"\bfent una L!", "fent una elaa."), (r"\bestrelles i salta per", "estrelles. Salta per"),
    (r"^Cavall! Salta en forma de L per sobre", "Cavall! Salta en forma de la lletra, elaa. Per sobre"),
    (r"\bestrelles i esquiva", "estrelles, i esquiva"), (r"\brecta i en diagonal", "recta, i en diagonal"),
    (r"\bMat de l'Escala", "mat, de l'Escala"), (r"\bfila 8 per fer", "fila 8, per fer"),  # sense pausa se sent «mata l'escala»
    (r"\bforma de lletra L\b", "forma d'una ela"), (r"\bforma de L\b", "forma d'una ela,"),
    (r"\b([Ss]alt|salt màgic) en L\b", r"\1 en forma d'una ela,"),
    (r"\bgran X\b", "gran ics,"),
    (r"\bde la A a la H\b", "de la lletra, à, fins a la lletra, hac"),
    (r"\bde b2 a b7\b", "de la casella be, dos, a la casella be, set,"),
    (r"\ba c7\b", "a la casella ce, set,"), (r"\ba e8\b", "a la casella, é, vuit,"),
    (r"\bde f7\b", "de la casella, efa, set,"),
    (r"\b1 cap\b", "un cap"), (r"\b1 pas\b", "un pas"), (r"\bnúmeros de l'1 al 8\b", "números, de l'u, al vuit"),
    (r"\b1, 2 endavant", "un, dos, endavant"),
    (r"\s*\(([^)]*)\)", r", \1,"), (r"^\.\.\.", ""), (r"\.\.\.", "."), (r"([!?])\1+", r"\1"),
    (r",([,.:!?])", r"\1"),
]
XIFRES = {"1": "u", "2": "dos", "3": "tres", "4": "quatre", "5": "cinc", "7": "set", "8": "vuit",
          "64": "seixanta-quatre"}


def forma_parlada(text):
    for patro, canvi in DICCIO:
        text = re.sub(patro, canvi, text)
    return re.sub(r"\d+", lambda m: XIFRES[m.group()], text)


# Paraules àtones: soles, espeak-ng les accentuaria
ATONES = {"la": "lə", "les": "ləs", "el": "əl", "els": "əls", "de": "də", "del": "dəl", "dels": "dəls",
          "a": "ə", "al": "əl", "als": "əls", "i": "i", "en": "ən", "per": "pəɾ", "pel": "pəl", "que": "kə",
          "es": "əs", "em": "əm", "ens": "əns", "amb": "əm", "o": "o", "si": "si", "un": "un", "una": "unə"}
# Paraules que espeak-ng no diu bé, o que cal dir senceres perquè un nen les entengui
PARAULES = {"peó": "pəəˈoo", "peons": "pəəˈoons",  # versió triada d'oïda per l'autor
            "campió": "kəmpiˈoː", "campions": "kəmpiˈoːns", "reina": "rˈejnə", "rei": "rˈej", "pastor": "pəstˈo", "protegeix-lo": "pɾutəʒˈɛʃlu", "regne": "rˈeŋnə",
            "transformo": "tɾənsfˈormu", "aprendre": "əpɾˈɛndɾə", "uau": "wˈaw", "blanc": "blˈaŋk", "cinc": "sˈiŋk",
            "tinc": "tˈiŋk",
            "peça": "pˈɛsə", "peces": "pˈɛsəs", "repte": "rˈɛptə", "secret": "səkɾˈɛt", "distret": "distɾˈɛt",
            "salt": "sˈalt", "salts": "sˈalts", "elaa": "ˈeːlə",  # «ela» dita sola, amb l'accent ben marcat
             "punt": "pˈunt", "hiii-ha": "iˈa", "zuum": "zˈum"}
_cau = {}


def paraula(mot):
    if mot not in _cau:
        ipa = ATONES.get(mot) or PARAULES.get(mot) or "".join(subprocess.run(
            ["espeak-ng", "-q", "--ipa", "-v", PARLAR, mot], check=True, capture_output=True, text=True).stdout.split())
        _cau[mot] = re.sub(r"^(ˈ?)ɾ", r"\1r", ipa)  # al començament de paraula l'erra és forta: «Reina»
    return _cau[mot]


def fonemes(text):
    """Paraula per paraula: dita la frase de cop, espeak-ng ajunta i escurça els sons, i no s'entén prou."""
    out = ""
    for paraules, signe in re.findall(r"([^.,;:!?]+)([.,;:!?]*\s*)", text.lower()):
        ipa = " ".join(paraula(m) for m in paraules.split() if re.search(r"\w", m))
        if ipa:
            out += re.sub(r"s (?=ˈ?[aeiouəɛɔ])", "z ", ipa) + signe  # «les estrelles»: essa sonora
    return out.strip()


def lliga(ona, maxim=0.05):
    """Escurça els silencis de dins de paraula (la t de «felicitats»), que el ritme pausat allarga massa.
    Les pauses de les comes duren més de 0,16 s i no es toquen."""
    h = 110
    e = np.array([np.sqrt(np.mean(ona[i:i + h] ** 2)) for i in range(0, len(ona) - h, h)])
    mut, out, i, ultim = e < 0.05 * e.max(), [], 0, 0
    while i < len(mut):
        j = i
        while j < len(mut) and mut[j]:
            j += 1
        if i and j < len(mut) and maxim * SR < (j - i) * h < 0.16 * SR:
            sobra = (j - i) * h - int(maxim * SR)
            mig = (i + j) * h // 2
            out.append(ona[ultim:mig - sobra // 2])
            ultim = mig + sobra - sobra // 2
        i = max(j, i + 1)
    return np.concatenate(out + [ona[ultim:]])


def sintetitza(sessio, frase, vivesa=VIVESA):
    ipa = fonemes(frase)
    ids = [ID[c] for c in ipa if c in ID]
    x = [0] * (2 * len(ids) + 1)
    x[1::2] = ids
    ona = sessio.run(None, {
        "x": np.array([x], np.int64), "x_lengths": np.array([len(x)], np.int64),
        "scales": np.array([vivesa, RITME], np.float32), "spks": np.array([LOCUTORA], np.int64)})[1].squeeze()
    ona = lliga(ona)
    fort = np.where(np.abs(ona) > 0.012 * np.abs(ona).max())[0]
    ona = ona[max(0, fort[0] - 600):fort[-1] + 1200].copy()
    ona *= 0.09 / np.sqrt(np.mean(ona[np.abs(ona) > 0.1 * np.abs(ona).max()] ** 2))
    n = int(0.012 * SR)
    ona[:n] *= np.linspace(0, 1, n)
    ona[-n:] *= np.linspace(1, 0, n)
    return ona


def frases(text):
    """Parteix en frases; les de menys de tres paraules van amb la del costat, que soles surten embarbussades."""
    trossos, pendent = [], ""
    for tros in re.findall(r"[^.!?]+[.!?]*", text):
        pendent = f"{pendent} {tros.strip()}".strip()
        if len(pendent.split()) >= 3:
            trossos.append(pendent)
            pendent = ""
    if pendent:  # una paraula final tota sola surt a trossos («felici-tats»): va amb la frase d'abans
        trossos[-1:] = [f"{trossos[-1]} {pendent}"] if trossos else [pendent]
    return trossos


def grava(sessio, linia, desti=VEU, vivesa=VIVESA):
    trossos = []
    for frase in frases(forma_parlada(linia["text"])):
        trossos += [sintetitza(sessio, frase, vivesa), np.zeros(int(PAUSA * SR), np.float32)]
    # Una mica de silenci al davant, que no es perdi la primera consonant
    ona = np.concatenate([np.zeros(int(0.12 * SR), np.float32)] + trossos[:-1])
    with tempfile.TemporaryDirectory() as dir_:
        wav = os.path.join(dir_, "v.wav")
        sf.write(wav, ona, SR)
        # Una mica menys de greus tapats i més presència, on viuen les consonants
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-af",
                        "highpass=f=80,equalizer=f=400:t=q:w=1:g=-2,equalizer=f=3000:t=q:w=0.9:g=2.5,"
                        "loudnorm=I=-16:TP=-1.5", "-ar", "22050", "-ac", "1",
                        "-codec:a", "libmp3lame", "-b:a", "80k",
                        os.path.join(desti, linia["key"] + ".mp3")], check=True)


def main():
    linies = json.loads(subprocess.run(["node", os.path.join(ARREL, "eines", "frases.mjs")],
                                       check=True, capture_output=True, text=True).stdout)
    claus = {l["key"] for l in linies}
    assert len(claus) == len(linies), "dues frases tenen la mateixa clau"
    os.makedirs(VEU, exist_ok=True)
    fets = {f[:-4] for f in os.listdir(VEU) if f.endswith(".mp3")}
    for vell in fets - claus:
        os.remove(os.path.join(VEU, vell + ".mp3"))
    pendents = [l for l in linies if "--tot" in sys.argv or l["key"] not in fets]
    opcions = onnxruntime.SessionOptions()
    opcions.intra_op_num_threads = 2
    sessio = onnxruntime.InferenceSession(MODEL, opcions, providers=["CPUExecutionProvider"])
    with ThreadPoolExecutor(3) as grup:
        list(grup.map(lambda l: grava(sessio, l), pendents))
    with open(os.path.join(ARREL, "js", "voice-lines.js"), "w", encoding="utf-8") as f:
        f.write("// Frases gravades a veu/<clau>.mp3. Fitxer generat per eines/veu.py: no l'editis a mà.\n"
                "export const VOICE_LINES = new Set([\n"
                + "".join(f"  '{l['key']}', // {l['text']}\n" for l in linies) + "]);\n")
    with open(os.path.join(VEU, "llista.json"), "w") as f:
        json.dump([l["key"] + ".mp3" for l in linies], f)
    print(f"{len(pendents)} gravades de {len(linies)} frases")


if __name__ == "__main__":
    main()
