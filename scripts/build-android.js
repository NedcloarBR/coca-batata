import { spawn } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const androidDir = join(__dirname, "..", "android");
const gradlew = process.platform === "win32" ? "gradlew.bat" : "./gradlew";

const build = spawn(
	gradlew,
	["assembleRelease", "-PreactNativeArchitectures=arm64-v8a"],
	{
		cwd: androidDir,
		stdio: "inherit",
		shell: true,
	},
);

build.on("close", (code) => {
	if (code !== 0) {
		console.error(`\nBuild failed with exit code ${code}`);
		process.exit(code);
	}

	const apkPath = "android/app/build/outputs/apk/release/app-release.apk";
	console.log(`\nBuild successful! APK: ${apkPath}`);
});