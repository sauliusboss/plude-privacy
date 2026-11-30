package expo.modules.crashlog

import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class CrashLogModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("CrashLog")

    // The last crash report, or null. Reading it removes it.
    Function("take") {
      val ctx = appContext.reactContext ?: return@Function null
      val f = CrashLog.file(ctx)
      if (!f.exists()) return@Function null
      val text = try { f.readText() } catch (_: Throwable) { null }
      f.delete()
      text
    }
  }
}
