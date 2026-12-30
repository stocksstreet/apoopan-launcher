package com.apoopan.launcher;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.hardware.camera2.CameraCharacteristics;
import android.hardware.camera2.CameraManager;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.BatteryManager;
import android.provider.ContactsContract;
import android.provider.Settings;
import android.provider.Telephony;
import android.speech.RecognizerIntent;
import android.speech.tts.TextToSpeech;
import android.util.Base64;
import androidx.activity.result.ActivityResult;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.ByteArrayOutputStream;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** The Android side of src/lib/native.ts. */
@CapacitorPlugin(
    name = "ApoopanNative",
    permissions = {
        @Permission(alias = "contacts", strings = { Manifest.permission.READ_CONTACTS }),
        @Permission(alias = "sms", strings = { Manifest.permission.READ_SMS }),
        @Permission(alias = "phone", strings = { Manifest.permission.CALL_PHONE })
    }
)
public class ApoopanNativePlugin extends Plugin {

    private static final int ICON_PX = 144;
    private static final int MAX_MESSAGES = 30;
    private static final Locale MALAYALAM = new Locale("ml", "IN");

    /**
     * Android does not let ordinary apps place emergency calls directly, so
     * these always open the phone's dialer with the number filled in.
     */
    private static final Set<String> EMERGENCY = new HashSet<>(Arrays.asList("100", "101", "102", "108", "112", "911", "999"));

    private final ExecutorService background = Executors.newSingleThreadExecutor();
    private TextToSpeech tts;

    private interface Work {
        void run() throws Exception;
    }

    private void inBackground(PluginCall call, Work work) {
        background.execute(() -> {
            try {
                work.run();
            } catch (Exception e) {
                call.reject(e.getClass().getSimpleName());
            }
        });
    }

    private static JSObject result(String key, boolean value) {
        JSObject o = new JSObject();
        o.put(key, value);
        return o;
    }

    private void start(Intent intent) {
        intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        getContext().startActivity(intent);
    }

    /* ---------- Phone status and settings ---------- */

    @PluginMethod
    public void getStatus(PluginCall call) {
        ConnectivityManager net = (ConnectivityManager) getContext().getSystemService(Context.CONNECTIVITY_SERVICE);
        NetworkCapabilities caps = net.getNetworkCapabilities(net.getActiveNetwork());
        String network = "offline";
        if (caps != null) {
            network = caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) ? "cellular" : "wifi";
        }

        int percent = 100;
        boolean charging = false;
        Intent battery = getContext().registerReceiver(null, new IntentFilter(Intent.ACTION_BATTERY_CHANGED));
        if (battery != null) {
            int level = battery.getIntExtra(BatteryManager.EXTRA_LEVEL, 100);
            int scale = battery.getIntExtra(BatteryManager.EXTRA_SCALE, 100);
            percent = Math.round((100f * level) / Math.max(1, scale));
            charging = battery.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0;
        }

        JSObject o = new JSObject();
        o.put("network", network);
        o.put("battery", percent);
        o.put("charging", charging);
        call.resolve(o);
    }

    @PluginMethod
    public void isDefaultHome(PluginCall call) {
        Intent home = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        ResolveInfo info = getContext().getPackageManager().resolveActivity(home, PackageManager.MATCH_DEFAULT_ONLY);
        call.resolve(result("value", info != null && getContext().getPackageName().equals(info.activityInfo.packageName)));
    }

    @PluginMethod
    public void openSettings(PluginCall call) {
        String target = call.getString("target", "system");
        String action = Settings.ACTION_SETTINGS;
        if ("home".equals(target)) action = Settings.ACTION_HOME_SETTINGS;
        if ("speech".equals(target)) action = "com.android.settings.TTS_SETTINGS";
        try {
            start(new Intent(action));
        } catch (ActivityNotFoundException | SecurityException e) {
            start(new Intent(Settings.ACTION_SETTINGS));
        }
        call.resolve();
    }

    /* ---------- Apps ---------- */

    @PluginMethod
    public void getInstalledApps(PluginCall call) {
        inBackground(call, () -> {
            PackageManager pm = getContext().getPackageManager();
            Intent launcher = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER);
            List<ResolveInfo> found = pm.queryIntentActivities(launcher, 0);
            found.sort(new ResolveInfo.DisplayNameComparator(pm));

            Set<String> seen = new HashSet<>();
            seen.add(getContext().getPackageName());
            JSArray apps = new JSArray();
            for (ResolveInfo info : found) {
                String packageName = info.activityInfo.packageName;
                if (!seen.add(packageName)) continue;
                JSObject app = new JSObject();
                app.put("name", info.loadLabel(pm).toString());
                app.put("packageName", packageName);
                app.put("icon", toDataUrl(info.loadIcon(pm)));
                apps.put(app);
            }
            JSObject o = new JSObject();
            o.put("apps", apps);
            call.resolve(o);
        });
    }

    private static String toDataUrl(Drawable icon) {
        Bitmap bitmap = Bitmap.createBitmap(ICON_PX, ICON_PX, Bitmap.Config.ARGB_8888);
        icon.setBounds(0, 0, ICON_PX, ICON_PX);
        icon.draw(new Canvas(bitmap));
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        bitmap.compress(Bitmap.CompressFormat.PNG, 100, out);
        bitmap.recycle();
        return "data:image/png;base64," + Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    private boolean launch(String packageName) {
        Intent intent = packageName == null ? null : getContext().getPackageManager().getLaunchIntentForPackage(packageName);
        if (intent == null) return false;
        try {
            start(intent);
            return true;
        } catch (ActivityNotFoundException | SecurityException e) {
            return false;
        }
    }

    @PluginMethod
    public void launchApp(PluginCall call) {
        call.resolve(result("launched", launch(call.getString("packageName"))));
    }

    /* ---------- Calls ---------- */

    @PluginMethod
    public void call(PluginCall call) {
        boolean direct = Boolean.TRUE.equals(call.getBoolean("direct", false));
        String number = call.getString("number", "");
        if (direct && !EMERGENCY.contains(number) && getPermissionState("phone") != PermissionState.GRANTED) {
            requestPermissionForAlias("phone", call, "phonePermissionResult");
        } else {
            placeCall(call);
        }
    }

    @PermissionCallback
    private void phonePermissionResult(PluginCall call) {
        placeCall(call); // Falls back to the dialer if permission was refused.
    }

    private void placeCall(PluginCall call) {
        String number = call.getString("number", "");
        if (number == null || number.isEmpty()) {
            call.reject("number is required");
            return;
        }
        boolean direct =
            Boolean.TRUE.equals(call.getBoolean("direct", false)) &&
            !EMERGENCY.contains(number) &&
            getPermissionState("phone") == PermissionState.GRANTED;
        try {
            start(new Intent(direct ? Intent.ACTION_CALL : Intent.ACTION_DIAL, Uri.fromParts("tel", number, null)));
            call.resolve(result("direct", direct));
        } catch (ActivityNotFoundException | SecurityException e) {
            call.reject("no phone app");
        }
    }

    /* ---------- Messages ---------- */

    @PluginMethod
    public void composeSms(PluginCall call) {
        Intent intent = new Intent(Intent.ACTION_SENDTO, Uri.fromParts("smsto", call.getString("number", ""), null));
        intent.putExtra("sms_body", call.getString("body", ""));
        try {
            start(intent);
            call.resolve();
        } catch (ActivityNotFoundException e) {
            call.reject("no SMS app");
        }
    }

    @PluginMethod
    public void openSmsApp(PluginCall call) {
        call.resolve(result("launched", launch(Telephony.Sms.getDefaultSmsPackage(getContext()))));
    }

    @PluginMethod
    public void openWhatsAppChat(PluginCall call) {
        Uri chat = Uri.parse("https://wa.me/" + Uri.encode(call.getString("number", "")));
        for (String packageName : new String[] { "com.whatsapp", "com.whatsapp.w4b" }) {
            try {
                start(new Intent(Intent.ACTION_VIEW, chat).setPackage(packageName));
                call.resolve(result("launched", true));
                return;
            } catch (ActivityNotFoundException e) {
                // Try the next one.
            }
        }
        call.resolve(result("launched", false));
    }

    @PluginMethod
    public void getSms(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) {
            readSms(call);
        } else if (Boolean.TRUE.equals(call.getBoolean("ask", false))) {
            requestPermissionForAlias("sms", call, "smsPermissionResult");
        } else {
            call.reject("permission needed");
        }
    }

    @PermissionCallback
    private void smsPermissionResult(PluginCall call) {
        if (getPermissionState("sms") == PermissionState.GRANTED) readSms(call);
        else call.reject("permission denied");
    }

    private void readSms(PluginCall call) {
        inBackground(call, () -> {
            String[] columns = { Telephony.Sms.ADDRESS, Telephony.Sms.BODY, Telephony.Sms.DATE, Telephony.Sms.READ };
            Map<String, String> names = new HashMap<>();
            JSArray messages = new JSArray();
            try (
                Cursor c = getContext()
                    .getContentResolver()
                    .query(Telephony.Sms.Inbox.CONTENT_URI, columns, null, null, Telephony.Sms.DATE + " DESC")
            ) {
                while (c != null && c.moveToNext() && messages.length() < MAX_MESSAGES) {
                    String address = c.getString(0);
                    String body = c.getString(1);
                    if (address == null || body == null || body.trim().isEmpty()) continue;
                    if (!names.containsKey(address)) names.put(address, contactName(address));
                    JSObject m = new JSObject();
                    m.put("sender", names.get(address));
                    m.put("phone", address);
                    m.put("text", body.trim());
                    m.put("date", c.getLong(2));
                    m.put("unread", c.getInt(3) == 0);
                    messages.put(m);
                }
            }
            JSObject o = new JSObject();
            o.put("messages", messages);
            call.resolve(o);
        });
    }

    /** The saved name for a number, or the number itself. */
    private String contactName(String number) {
        if (getPermissionState("contacts") != PermissionState.GRANTED) return number;
        Uri uri = Uri.withAppendedPath(ContactsContract.PhoneLookup.CONTENT_FILTER_URI, Uri.encode(number));
        String[] columns = { ContactsContract.PhoneLookup.DISPLAY_NAME };
        try (Cursor c = getContext().getContentResolver().query(uri, columns, null, null, null)) {
            if (c != null && c.moveToFirst() && c.getString(0) != null) return c.getString(0);
        } catch (IllegalArgumentException e) {
            // Sender names such as "VM-BANK" are not valid lookups.
        }
        return number;
    }

    /* ---------- Contacts ---------- */

    @PluginMethod
    public void getContacts(PluginCall call) {
        if (getPermissionState("contacts") == PermissionState.GRANTED) readContacts(call);
        else requestPermissionForAlias("contacts", call, "contactsPermissionResult");
    }

    @PermissionCallback
    private void contactsPermissionResult(PluginCall call) {
        if (getPermissionState("contacts") == PermissionState.GRANTED) readContacts(call);
        else call.reject("permission denied");
    }

    private void readContacts(PluginCall call) {
        inBackground(call, () -> {
            String[] columns = {
                ContactsContract.CommonDataKinds.Phone.DISPLAY_NAME,
                ContactsContract.CommonDataKinds.Phone.NUMBER
            };
            JSArray contacts = new JSArray();
            try (
                Cursor c = getContext()
                    .getContentResolver()
                    .query(ContactsContract.CommonDataKinds.Phone.CONTENT_URI, columns, null, null, columns[0] + " ASC")
            ) {
                while (c != null && c.moveToNext()) {
                    if (c.getString(0) == null || c.getString(1) == null) continue;
                    JSObject contact = new JSObject();
                    contact.put("name", c.getString(0));
                    contact.put("phone", c.getString(1));
                    contacts.put(contact);
                }
            }
            JSObject o = new JSObject();
            o.put("contacts", contacts);
            call.resolve(o);
        });
    }

    /* ---------- Torch ---------- */

    @PluginMethod
    public void setTorch(PluginCall call) {
        boolean enabled = Boolean.TRUE.equals(call.getBoolean("enabled", false));
        inBackground(call, () -> {
            CameraManager cameras = (CameraManager) getContext().getSystemService(Context.CAMERA_SERVICE);
            for (String id : cameras.getCameraIdList()) {
                Boolean flash = cameras.getCameraCharacteristics(id).get(CameraCharacteristics.FLASH_INFO_AVAILABLE);
                if (Boolean.TRUE.equals(flash)) {
                    cameras.setTorchMode(id, enabled);
                    call.resolve(result("enabled", enabled));
                    return;
                }
            }
            call.reject("no flash");
        });
    }

    /* ---------- Speech ---------- */

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        getActivity().runOnUiThread(() -> {
            if (tts != null) {
                speakNow(call, text);
                return;
            }
            tts = new TextToSpeech(getContext().getApplicationContext(), (status) ->
                // Posted so that `tts` is assigned even if this runs at once.
                getActivity().runOnUiThread(() -> {
                    if (status != TextToSpeech.SUCCESS) {
                        closeSpeech();
                        call.resolve(result("spoken", false));
                    } else {
                        speakNow(call, text);
                    }
                })
            );
        });
    }

    private void speakNow(PluginCall call, String text) {
        if (tts == null || tts.setLanguage(MALAYALAM) < TextToSpeech.LANG_AVAILABLE) {
            // Closed so that a voice installed later is picked up next time.
            closeSpeech();
            call.resolve(result("spoken", false));
            return;
        }
        tts.setSpeechRate(0.9f);
        int queued = tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "apoopan");
        call.resolve(result("spoken", queued == TextToSpeech.SUCCESS));
    }

    private void closeSpeech() {
        if (tts != null) tts.shutdown();
        tts = null;
    }

    @PluginMethod
    public void stopSpeaking(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            if (tts != null) tts.stop();
            call.resolve();
        });
    }

    @PluginMethod
    public void listen(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "ml-IN");
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, "ml-IN");
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, "മലയാളത്തിൽ പറയൂ");
        try {
            startActivityForResult(call, intent, "listenResult");
        } catch (ActivityNotFoundException e) {
            call.reject("no speech recognition");
        }
    }

    @ActivityCallback
    private void listenResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String transcript = "";
        Intent data = result.getData();
        if (result.getResultCode() == Activity.RESULT_OK && data != null) {
            ArrayList<String> heard = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
            if (heard != null && !heard.isEmpty()) transcript = heard.get(0);
        }
        JSObject o = new JSObject();
        o.put("transcript", transcript);
        call.resolve(o);
    }

    @Override
    protected void handleOnDestroy() {
        closeSpeech();
        background.shutdown();
        super.handleOnDestroy();
    }
}
