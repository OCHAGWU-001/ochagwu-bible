package com.isaac.ochagwubible;
import android.app.Activity;
import android.content.Context;
import android.media.AudioAttributes;
import android.media.MediaPlayer;
import android.net.ConnectivityManager;
import android.net.NetworkCapabilities;
import android.os.Bundle;
import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.BufferedReader;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;
/** OCHAGWU Bible — WebView wrapper.
 *  Complete KJV text works fully offline. Chapter audio (exact Male/Female
 *  voices) streams from Isaac's GitHub Releases when the user turns on
 *  mobile data/Wi-Fi, or downloads per book for offline listening.
 *  Author: Isaac Ochagwu Ijachi */
public class MainActivity extends Activity {
    private WebView web;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private String pendingText;
    private boolean pendingFemale;
    private MediaPlayer player;
    private final ExecutorService io = Executors.newFixedThreadPool(3);

    public class TtsBridge {
        @JavascriptInterface
        public void speak(String text, boolean female) {
            runOnUiThread(() -> speakNow(text, female));
        }
    }

    /** Native audio: streaming, per-book offline download, manifest fetch.
     *  Done natively because a file:// WebView page cannot fetch() GitHub
     *  release assets (no CORS headers) and needs resumable file storage. */
    public class AudioBridge {
        private File audioDir() {
            File d = new File(getFilesDir(), "audio");
            if (!d.exists()) d.mkdirs();
            return d;
        }
        private File chapterFile(String gender, int book, int chapter) {
            return new File(audioDir(), gender + "-" + book + "-" + chapter + ".mp3");
        }
        @JavascriptInterface
        public boolean isOnline() {
            try {
                ConnectivityManager cm = (ConnectivityManager) getSystemService(Context.CONNECTIVITY_SERVICE);
                NetworkCapabilities nc = cm.getNetworkCapabilities(cm.getActiveNetwork());
                return nc != null && (nc.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                        || nc.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR)
                        || nc.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET));
            } catch (Exception e) { return false; }
        }
        @JavascriptInterface
        public boolean isDownloaded(String gender, int book, int chapter) {
            File f = chapterFile(gender, book, chapter);
            return f.exists() && f.length() > 10000;
        }
        @JavascriptInterface
        public int downloadedCount(String gender, int book, int totalChapters) {
            int n = 0;
            for (int ch = 1; ch <= totalChapters; ch++) if (isDownloaded(gender, book, ch)) n++;
            return n;
        }
        @JavascriptInterface
        public void deleteBook(String gender, int book, int totalChapters) {
            for (int ch = 1; ch <= totalChapters; ch++) {
                File f = chapterFile(gender, book, ch);
                if (f.exists()) f.delete();
            }
        }
        /** Download every listed chapter of one book/voice, skipping files
         *  already saved (resumable). urlsCsv is parallel to chaptersCsv.
         *  Progress: window.onBookDownloadProgress(gender,book,done,total,failed) */
        @JavascriptInterface
        public void downloadBook(final String gender, final int book,
                                 final String chaptersCsv, final String urlsCsv) {
            io.execute(() -> {
                String[] chapters = chaptersCsv.isEmpty() ? new String[0] : chaptersCsv.split(",");
                String[] urls = urlsCsv.isEmpty() ? new String[0] : urlsCsv.split(",");
                int total = chapters.length, done = 0, failed = 0;
                for (int i = 0; i < total; i++) {
                    int ch = Integer.parseInt(chapters[i].trim());
                    File out = chapterFile(gender, book, ch);
                    if (out.exists() && out.length() > 10000) { done++; }
                    else if (downloadTo(urls[i].trim(), out)) { done++; }
                    else { failed++; }
                    final int d = done, f = failed;
                    runOnUiThread(() -> js("window.onBookDownloadProgress&&onBookDownloadProgress("
                            + JSONObject.quote(gender) + "," + book + "," + d + "," + total + "," + f + ")"));
                }
            });
        }
        private boolean downloadTo(String url, File out) {
            File part = new File(out.getAbsolutePath() + ".part");
            try {
                HttpURLConnection c = openFollowingRedirects(url);
                if (c.getResponseCode() != 200) return false;
                try (InputStream in = c.getInputStream();
                     FileOutputStream fos = new FileOutputStream(part)) {
                    byte[] buf = new byte[65536]; int r;
                    while ((r = in.read(buf)) > 0) fos.write(buf, 0, r);
                }
                if (part.length() <= 10000) { part.delete(); return false; }
                if (out.exists()) out.delete();
                return part.renameTo(out);
            } catch (Exception e) {
                if (part.exists()) part.delete();
                return false;
            }
        }
        private HttpURLConnection openFollowingRedirects(String url) throws Exception {
            String current = url;
            for (int hop = 0; hop < 6; hop++) {
                HttpURLConnection c = (HttpURLConnection) new URL(current).openConnection();
                c.setInstanceFollowRedirects(false);
                c.setConnectTimeout(20000); c.setReadTimeout(60000);
                c.setRequestProperty("User-Agent", "OCHAGWU-Bible-Android");
                int code = c.getResponseCode();
                if (code == 301 || code == 302 || code == 303 || code == 307 || code == 308) {
                    String loc = c.getHeaderField("Location");
                    c.disconnect();
                    if (loc == null) throw new Exception("redirect without location");
                    current = new URL(new URL(current), loc).toString();
                    continue;
                }
                return c;
            }
            throw new Exception("too many redirects");
        }
        /** Fetch the audio manifest JSON; result via window.onAudioManifest(textOrEmpty). */
        @JavascriptInterface
        public void fetchManifest(final String url) {
            io.execute(() -> {
                String text = "";
                try {
                    HttpURLConnection c = openFollowingRedirects(url);
                    if (c.getResponseCode() == 200) {
                        StringBuilder sb = new StringBuilder();
                        try (BufferedReader br = new BufferedReader(new InputStreamReader(
                                c.getInputStream(), StandardCharsets.UTF_8))) {
                            String line; while ((line = br.readLine()) != null) sb.append(line);
                        }
                        text = sb.toString();
                    }
                } catch (Exception ignored) {}
                final String result = text;
                runOnUiThread(() -> js("window.onAudioManifest&&onAudioManifest("
                        + JSONObject.quote(result) + ")"));
            });
        }
        @JavascriptInterface
        public void playDownloaded(String gender, int book, int chapter) {
            runOnUiThread(() -> playSource(chapterFile(gender, book, chapter).getAbsolutePath()));
        }
        @JavascriptInterface
        public void playUrl(final String url) {
            runOnUiThread(() -> playSource(url));
        }
        @JavascriptInterface
        public void stopAudio() {
            runOnUiThread(() -> { if (player != null) { player.stop(); player.release(); player = null; } });
        }
    }

    private void js(String script) {
        if (web != null) web.evaluateJavascript(script, null);
    }
    private void playSource(String source) {
        try {
            if (player != null) { player.release(); player = null; }
            player = new MediaPlayer();
            player.setAudioAttributes(new AudioAttributes.Builder()
                    .setUsage(AudioAttributes.USAGE_MEDIA)
                    .setContentType(AudioAttributes.CONTENT_TYPE_SPEECH).build());
            player.setDataSource(source);
            player.setOnPreparedListener(MediaPlayer::start);
            player.setOnCompletionListener(mp -> js("window.onChapterAudioEnded&&onChapterAudioEnded()"));
            player.setOnErrorListener((mp, what, extra) -> {
                js("window.onChapterAudioError&&onChapterAudioError()");
                return true;
            });
            player.prepareAsync();
        } catch (Exception e) {
            js("window.onChapterAudioError&&onChapterAudioError()");
        }
    }

    private void speakNow(String text, boolean female) {
        if (!ttsReady || tts == null) { pendingText = text; pendingFemale = female; return; }
        try {
            tts.setLanguage(Locale.US);
            Voice chosen = null;
            if (tts.getVoices() != null) {
                for (Voice v : tts.getVoices()) {
                    String n = v.getName() == null ? "" : v.getName().toLowerCase(Locale.US);
                    boolean isFemale = n.contains("female") || n.contains("-f-") || n.endsWith("f00")
                            || n.contains("zira") || n.contains("aria") || n.contains("jenny");
                    boolean isMale = n.contains("male") || n.contains("-m-") || n.endsWith("m00")
                            || n.contains("david") || n.contains("guy") || n.contains("daniel");
                    if (female ? isFemale : isMale) { chosen = v; break; }
                }
            }
            if (chosen != null) tts.setVoice(chosen);
            tts.setPitch(female ? 1.08f : 0.92f);
            tts.setSpeechRate(0.92f);
            tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "ochagwu-verse");
        } catch (Exception ignored) {}
    }

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        tts = new TextToSpeech(this, status -> {
            ttsReady = status == TextToSpeech.SUCCESS;
            if (ttsReady) {
                tts.setLanguage(Locale.US);
                if (pendingText != null) { speakNow(pendingText, pendingFemale); pendingText = null; }
            }
        });
        web = new WebView(this);
        web.setContentDescription("OCHAGWU Bible");
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        web.addJavascriptInterface(new TtsBridge(), "AndroidTTS");
        web.addJavascriptInterface(new AudioBridge(), "AndroidAudio");
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient());
        setContentView(web);
        web.loadUrl("file:///android_asset/index.html");
    }
    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
    @Override protected void onDestroy() {
        if (player != null) { player.release(); player = null; }
        io.shutdownNow();
        if (tts != null) { tts.stop(); tts.shutdown(); }
        super.onDestroy();
    }
}
