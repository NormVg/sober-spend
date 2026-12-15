package expo.modules.upishare

import android.content.ClipData
import android.content.Intent
import android.content.pm.PackageManager
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.net.Uri
import android.util.Base64
import androidx.core.content.FileProvider
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream
import java.io.File

class UpiShareFileProvider : FileProvider()

class UpiShareModule : Module() {
  private val context get() = appContext.reactContext ?: throw CodedException("No context")

  override fun definition() = ModuleDefinition {
    Name("UpiShare")

    // Every installed app that can handle a UPI payment, from the user's phone.
    // Works because the manifest declares <queries> for the upi scheme.
    AsyncFunction("listUpiApps") {
      val pm = context.packageManager
      val probe = Intent(Intent.ACTION_VIEW, Uri.parse("upi://pay?pa=test@upi&pn=test"))
      @Suppress("DEPRECATION")
      val infos = pm.queryIntentActivities(probe, PackageManager.MATCH_ALL)
      infos
        .distinctBy { it.activityInfo.packageName }
        .map { info ->
          val pkg = info.activityInfo.packageName
          mapOf(
            "packageName" to pkg,
            "label" to info.loadLabel(pm).toString(),
            "icon" to iconBase64(info.loadIcon(pm)),
          )
        }
        .sortedBy { it["label"] as String }
    }

    // unfold's method: write the QR PNG and send it straight to ONE app with
    // ACTION_SEND image/png + setPackage — no share sheet. The UPI app reads
    // the QR as if scanned, so it isn't a third-party payment link.
    AsyncFunction("shareQrToApp") { pngBase64: String, packageName: String ->
      val dir = File(context.cacheDir, "upi").apply { mkdirs() }
      val file = File(dir, "upi-qr.png")
      file.writeBytes(Base64.decode(pngBase64, Base64.DEFAULT))

      val uri = FileProvider.getUriForFile(context, "${context.packageName}.upishare", file)
      val intent = Intent(Intent.ACTION_SEND).apply {
        type = "image/png"
        putExtra(Intent.EXTRA_STREAM, uri)
        clipData = ClipData.newRawUri("upi-qr", uri)
        setPackage(packageName)
        addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
      }

      // Bail early if this app doesn't accept shared images.
      if (intent.resolveActivity(context.packageManager) == null) {
        throw CodedException("NO_IMAGE_HANDLER", "This app can't receive a QR image", null)
      }

      val activity = appContext.currentActivity
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        context.startActivity(intent)
      }
      true
    }
  }

  private fun iconBase64(d: Drawable): String {
    val size = 96
    val bmp = if (d is BitmapDrawable && d.bitmap != null) {
      Bitmap.createScaledBitmap(d.bitmap, size, size, true)
    } else {
      Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888).also {
        val c = Canvas(it)
        d.setBounds(0, 0, size, size)
        d.draw(c)
      }
    }
    val out = ByteArrayOutputStream()
    bmp.compress(Bitmap.CompressFormat.PNG, 100, out)
    return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
  }
}
