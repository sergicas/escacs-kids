import javax.inject.Inject

plugins {
    id("com.android.application")
}

// L'app porta a dins la mateixa web que es publica: aquí no es copia res a mà.
abstract class CopiaWeb : DefaultTask() {
    @get:OutputDirectory abstract val sortida: DirectoryProperty
    @get:Internal abstract val web: DirectoryProperty
    @get:Inject abstract val fitxers: FileSystemOperations

    @TaskAction
    fun copia() {
        fitxers.sync {
            from(web) { include("index.html", "manifest.json", "css/**", "js/**", "fonts/**", "veu/*.mp3", "icons/*.png") }
            into(sortida.get().dir("www"))
        }
    }
}

val copiaWeb = tasks.register<CopiaWeb>("copiaWeb") {
    web.set(rootProject.layout.projectDirectory.dir("../.."))
    outputs.upToDateWhen { false }
}

android {
    namespace = "cat.sergicastillo.escacsperajugar"
    compileSdk = 36

    defaultConfig {
        applicationId = "cat.sergicastillo.escacsperajugar"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

androidComponents {
    onVariants { variant ->
        variant.sources.assets?.addGeneratedSourceDirectory(copiaWeb, CopiaWeb::sortida)
    }
}
