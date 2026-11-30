plugins {
    id("com.android.application")
}

android {
    namespace = "id.ruanguang.app"
    compileSdk = 37

    defaultConfig {
        applicationId = "id.ruanguang.app"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"
        testInstrumentationRunner = "android.test.InstrumentationTestRunner"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

val webSource = rootProject.projectDir.parentFile
val buildFinanceWeb = tasks.register<Exec>("buildFinanceWeb") {
    workingDir(webSource)
    if (System.getProperty("os.name").startsWith("Windows", ignoreCase = true)) {
        commandLine("cmd", "/c", "npm run build")
    } else {
        commandLine("npm", "run", "build")
    }
}

val syncFinanceWebAssets = tasks.register<Sync>("syncFinanceWebAssets") {
    dependsOn(buildFinanceWeb)
    from(webSource.resolve("dist"))
    into(layout.projectDirectory.dir("src/main/assets/www"))
}

tasks.named("preBuild").configure {
    dependsOn(syncFinanceWebAssets)
}

dependencies {
    testImplementation("junit:junit:4.13.2")
}
