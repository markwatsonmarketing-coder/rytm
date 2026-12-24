package pl.rytm.app;

import android.Manifest;
import android.app.NotificationManager;
import android.content.ContentValues;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Environment;
import android.os.PowerManager;
import android.provider.MediaStore;
import android.provider.Settings;
import android.util.Base64;

import androidx.core.app.ActivityCompat;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

@CapacitorPlugin(name = "RytmAlarm")
public class RytmAlarmPlugin extends Plugin {

    @PluginMethod
    public void sync(PluginCall call) {
        JSArray alarms = call.getArray("alarms");
        if (alarms == null) {
            call.reject("alarms missing");
            return;
        }
        Alarms.replace(getContext(), alarms);
        call.resolve();
    }

    /** Stores the user's own song so it can ring while the app is closed. */
    @PluginMethod
    public void saveSong(PluginCall call) {
        File file = new File(getContext().getFilesDir(), AlarmService.SONG_FILE);
        String data = call.getString("data", "");
        if (data.isEmpty()) {
            file.delete();
            call.resolve();
            return;
        }
        try (FileOutputStream out = new FileOutputStream(file)) {
            out.write(Base64.decode(data, Base64.DEFAULT));
            call.resolve();
        } catch (Exception e) {
            call.reject("Nie udało się zapisać piosenki", e);
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        getContext().startService(
                new Intent(getContext(), AlarmService.class).setAction(AlarmService.ACTION_STOP));
        call.resolve();
    }

    @PluginMethod
    public void status(PluginCall call) {
        NotificationManager nm = getContext().getSystemService(NotificationManager.class);
        PowerManager power = getContext().getSystemService(PowerManager.class);
        JSObject result = new JSObject();
        result.put("notifications", nm.areNotificationsEnabled());
        result.put("exact", Alarms.canScheduleExact(getContext()));
        result.put("fullScreen", Build.VERSION.SDK_INT < 34 || nm.canUseFullScreenIntent());
        result.put("battery", power.isIgnoringBatteryOptimizations(getContext().getPackageName()));
        call.resolve(result);
    }

    /** Asks for, or opens the settings screen of, one permission. */
    @PluginMethod
    public void openPermission(PluginCall call) {
        String name = call.getString("name", "");
        Uri app = Uri.parse("package:" + getContext().getPackageName());
        Intent intent = null;
        if ("notifications".equals(name)) {
            if (Build.VERSION.SDK_INT >= 33) {
                ActivityCompat.requestPermissions(getActivity(),
                        new String[]{Manifest.permission.POST_NOTIFICATIONS}, 41);
            }
            if (!getContext().getSystemService(NotificationManager.class).areNotificationsEnabled()
                    && Build.VERSION.SDK_INT < 33) {
                intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, getContext().getPackageName());
            }
        } else if ("exact".equals(name) && Build.VERSION.SDK_INT >= 31) {
            intent = new Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, app);
        } else if ("fullScreen".equals(name) && Build.VERSION.SDK_INT >= 34) {
            intent = new Intent(Settings.ACTION_MANAGE_APP_USE_FULL_SCREEN_INTENT, app);
        } else if ("battery".equals(name)) {
            intent = new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, app);
        }
        if (intent != null) getActivity().startActivity(intent);
        call.resolve();
    }

    /** Writes a backup file into the Downloads folder. */
    @PluginMethod
    public void saveBackup(PluginCall call) {
        String name = call.getString("name", "rytm-kopia.json");
        byte[] content = call.getString("content", "").getBytes(StandardCharsets.UTF_8);
        try {
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues values = new ContentValues();
                values.put(MediaStore.Downloads.DISPLAY_NAME, name);
                values.put(MediaStore.Downloads.MIME_TYPE, "application/json");
                Uri uri = getContext().getContentResolver()
                        .insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                try (OutputStream out = getContext().getContentResolver().openOutputStream(uri)) {
                    out.write(content);
                }
            } else {
                File dir = getContext().getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                try (FileOutputStream out = new FileOutputStream(new File(dir, name))) {
                    out.write(content);
                }
            }
            call.resolve();
        } catch (Exception e) {
            call.reject("Nie udało się zapisać kopii", e);
        }
    }
}
