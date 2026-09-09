allprojects {
    repositories {
        google()
        mavenCentral()
        // Use Flutter's local engine cache — avoids downloading from dl.google.com
        maven {
            url = uri("C:/eyasualex/flutter/bin/cache/downloads/gradle")
        }
        maven {
            url = uri("C:/eyasualex/flutter/bin/cache/artifacts/engine")
        }
    }
}

// Skip all lintVital* tasks across every subproject — these pull deps not cached locally
subprojects {
    afterEvaluate {
        tasks.matching { it.name.startsWith("lintVital") }.configureEach {
            enabled = false
        }
    }
}

val newBuildDir: Directory =
    rootProject.layout.buildDirectory
        .dir("../../build")
        .get()
rootProject.layout.buildDirectory.value(newBuildDir)

subprojects {
    val newSubprojectBuildDir: Directory = newBuildDir.dir(project.name)
    project.layout.buildDirectory.value(newSubprojectBuildDir)
}
subprojects {
    project.evaluationDependsOn(":app")
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
