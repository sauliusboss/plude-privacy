package expo.modules.crashlog

import android.app.Application
import android.content.Context
import android.os.Build
import android.util.Log
import expo.modules.core.interfaces.ApplicationLifecycleListener
import expo.modules.core.interfaces.Package
import java.io.File

// Installs a crash catcher as early as possible (every process start, also background services),
// writes the stack trace of an uncaught exception to a file, then lets Android handle the crash as usual.
class CrashLogPackage : Package {
  override fun createApplicationLifecycleListeners(context: Context): List<ApplicationLifecycleListener> =
    listOf(object : ApplicationLifecycleListener {
      override fun onCreate(application: Application) {
        CrashLog.install(application)
      }
    })
}

object CrashLog {
  private const val NAME = "plude-last-crash.txt"
  @Volatile private var installed = false

  fun file(ctx: Context) = File(ctx.filesDir, NAME)

  fun install(app: Application) {
    if (installed) return
    installed = true
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      try {
        val version = try {
          val p = app.packageManager.getPackageInfo(app.packageName, 0)
          "${p.versionName} (${if (Build.VERSION.SDK_INT >= 28) p.longVersionCode else @Suppress("DEPRECATION") p.versionCode.toLong()})"
        } catch (_: Throwable) { "?" }
        val text = buildString {
          append("time: ").append(System.currentTimeMillis()).append('\n')
          append("app: ").append(version).append('\n')
          append("device: ").append(Build.MANUFACTURER).append(' ').append(Build.MODEL).append(", Android ").append(Build.VERSION.RELEASE).append('\n')
          append("thread: ").append(thread.name).append('\n')
          append(Log.getStackTraceString(error).take(12000))
        }
        file(app).writeText(text)
      } catch (_: Throwable) {
      }
      previous?.uncaughtException(thread, error)
    }
  }
}
