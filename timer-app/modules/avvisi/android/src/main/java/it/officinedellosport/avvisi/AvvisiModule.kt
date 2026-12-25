package it.officinedellosport.avvisi

import android.app.AlarmManager
import android.app.Notification
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record

// Un numero solo per tutti: ogni avviso prende il posto di quello prima. Con uno
// per fase Android li raggruppa, e dal secondo in poi li mostra senza suono.
private const val NOTIFICA = 1
private const val MASSIMO = 60

class Fase : Record {
  @Field val quando: Double = 0.0
  @Field val canale: String = ""
  @Field val titolo: String = ""
  @Field val testo: String = ""
}

class AvvisiModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()

  override fun definition() = ModuleDefinition {
    Name("Avvisi")

    Function("programma") { fasi: List<Fase> ->
      annulla(context)
      val sveglie = context.getSystemService(AlarmManager::class.java)
      fasi.take(MASSIMO).forEachIndexed { i, f ->
        val intent = Intent(context, Avviso::class.java)
          .putExtra("canale", f.canale)
          .putExtra("titolo", f.titolo)
          .putExtra("testo", f.testo)
        val suona = PendingIntent.getBroadcast(
          context, i, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        // come una sveglia: è l'unico modo che Android non rimanda col telefono fermo
        sveglie.setAlarmClock(AlarmManager.AlarmClockInfo(f.quando.toLong(), apri(context)), suona)
      }
    }

    Function("annulla") { annulla(context) }
  }
}

private fun annulla(context: Context) {
  val sveglie = context.getSystemService(AlarmManager::class.java)
  for (i in 0 until MASSIMO) {
    PendingIntent.getBroadcast(
      context, i, Intent(context, Avviso::class.java), PendingIntent.FLAG_NO_CREATE or PendingIntent.FLAG_IMMUTABLE
    )?.let {
      sveglie.cancel(it)
      it.cancel()
    }
  }
  context.getSystemService(NotificationManager::class.java).cancel(NOTIFICA)
}

private fun apri(context: Context): PendingIntent? =
  context.packageManager.getLaunchIntentForPackage(context.packageName)?.let {
    PendingIntent.getActivity(context, 0, it, PendingIntent.FLAG_IMMUTABLE)
  }

class Avviso : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    val notifica = Notification.Builder(context, intent.getStringExtra("canale"))
      .setSmallIcon(context.applicationInfo.icon)
      .setContentTitle(intent.getStringExtra("titolo"))
      .setContentText(intent.getStringExtra("testo"))
      // se no Android abbassa gli avvisi troppo vicini
      .setCategory(Notification.CATEGORY_ALARM)
      .setContentIntent(apri(context))
      .setAutoCancel(true)
      .build()
    context.getSystemService(NotificationManager::class.java).notify(NOTIFICA, notifica)
  }
}
