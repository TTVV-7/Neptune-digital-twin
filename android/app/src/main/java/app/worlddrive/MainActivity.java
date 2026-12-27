package app.worlddrive;

import android.app.AlertDialog;
import android.net.ConnectivityManager;
import android.net.Network;
import android.net.NetworkCapabilities;
import android.net.Uri;
import android.os.Bundle;

import androidx.browser.customtabs.CustomTabsCallback;

import com.google.androidbrowserhelper.trusted.LauncherActivity;

/** Opens worlddrive.app full screen, or says there's no connection. */
public class MainActivity extends LauncherActivity {

    private boolean offline;
    private AlertDialog notice;
    private final ConnectivityManager.NetworkCallback back = new ConnectivityManager.NetworkCallback() {
        @Override
        public void onCapabilitiesChanged(Network network, NetworkCapabilities can) {
            if (can.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET)) runOnUiThread(MainActivity.this::carryOn);
        }
    };
    private boolean listening;

    @Override
    protected void onCreate(Bundle state) {
        // Set first: the launcher asks shouldLaunchImmediately() as it's created.
        offline = !isOnline();
        super.onCreate(state);
        if (offline) sayOffline();
    }

    @Override
    protected boolean shouldLaunchImmediately() {
        return !offline;
    }

    /** Every address is opened with app=android, which the site knows the app by (src/drive-app/in-app.js). */
    @Override
    protected Uri getLaunchingUrl() {
        Uri url = super.getLaunchingUrl();
        if (url.getQueryParameter("app") != null) return url;
        return url.buildUpon().appendQueryParameter("app", "android").build();
    }

    /** A page that doesn't load stays Chrome's to show: the default closes the app instead. */
    @Override
    protected CustomTabsCallback getCustomTabsCallback() {
        return new CustomTabsCallback();
    }

    /** While the notice is on screen, a connection that comes back opens the game without a tap. */
    @Override
    protected void onStart() {
        super.onStart();
        if (!offline) return;
        getSystemService(ConnectivityManager.class).registerDefaultNetworkCallback(back);
        listening = true;
    }

    @Override
    protected void onStop() {
        stopListening();
        super.onStop();
    }

    @Override
    protected void onDestroy() {
        if (notice != null) notice.dismiss();
        super.onDestroy();
    }

    private void stopListening() {
        if (!listening) return;
        listening = false;
        getSystemService(ConnectivityManager.class).unregisterNetworkCallback(back);
    }

    private void carryOn() {
        if (!offline || !listening || isFinishing()) return;
        offline = false;
        stopListening();
        notice.dismiss();
        launchTwa();
    }

    private void sayOffline() {
        notice = new AlertDialog.Builder(this, android.R.style.Theme_DeviceDefault_Dialog_Alert)
                .setTitle(R.string.offline_title)
                .setMessage(R.string.offline_message)
                .setCancelable(false)
                .setPositiveButton(R.string.offline_retry, (dialog, which) -> {
                    if (isOnline()) carryOn();
                    else sayOffline();
                })
                .setNegativeButton(R.string.offline_close, (dialog, which) -> finish())
                .show();
    }

    private boolean isOnline() {
        ConnectivityManager connections = getSystemService(ConnectivityManager.class);
        NetworkCapabilities network = connections.getNetworkCapabilities(connections.getActiveNetwork());
        return network != null && network.hasCapability(NetworkCapabilities.NET_CAPABILITY_INTERNET);
    }
}
