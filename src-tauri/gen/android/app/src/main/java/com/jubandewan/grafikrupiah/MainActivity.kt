package com.jubandewan.grafikrupiah

import android.graphics.Color
import android.os.Bundle
import android.view.View
import android.view.WindowManager
import android.webkit.WebView
import androidx.activity.OnBackPressedCallback
import androidx.activity.SystemBarStyle
import androidx.activity.enableEdgeToEdge
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat

class MainActivity : TauriActivity() {
  private var appWebView: WebView? = null
  private var insetTopCss: Float = 0f
  private var insetBottomCss: Float = 0f
  private var insetLeftCss: Float = 0f
  private var insetRightCss: Float = 0f

  override fun onCreate(savedInstanceState: Bundle?) {
    val statusBarColor = Color.parseColor("#111827")
    val navBarColor = Color.parseColor("#0B0F14")

    enableEdgeToEdge(
      statusBarStyle = SystemBarStyle.dark(statusBarColor),
      navigationBarStyle = SystemBarStyle.dark(navBarColor)
    )
    super.onCreate(savedInstanceState)

    window.decorView.setBackgroundColor(navBarColor)
    window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

    // Sync system bar and display cutout insets into CSS --safe-* variables for reliable edge-to-edge layout.
    ViewCompat.setOnApplyWindowInsetsListener(window.decorView) { view, windowInsets ->
      val bars = windowInsets.getInsets(
        WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout()
      )
      val density = resources.displayMetrics.density.coerceAtLeast(1f)
      insetTopCss = bars.top / density
      insetBottomCss = bars.bottom / density
      insetLeftCss = bars.left / density
      insetRightCss = bars.right / density
      pushSafeInsetsToWebView()
      ViewCompat.onApplyWindowInsets(view, windowInsets)
    }

    onBackPressedDispatcher.addCallback(
      this,
      object : OnBackPressedCallback(true) {
        override fun handleOnBackPressed() {
          val wv = appWebView
          if (wv != null) {
            wv.evaluateJavascript(
              "window.__grafikRupiahOnAndroidBack && window.__grafikRupiahOnAndroidBack();",
              null
            )
          } else {
            finish()
          }
        }
      }
    )
  }

  override fun onWebViewCreate(webView: WebView) {
    super.onWebViewCreate(webView)
    appWebView = webView
    webView.setBackgroundColor(Color.parseColor("#0B0F14"))
    webView.overScrollMode = View.OVER_SCROLL_NEVER
    webView.settings.mediaPlaybackRequiresUserGesture = false

    // Push safe-area insets once the document initializes and again after layout settles.
    webView.postDelayed({ pushSafeInsetsToWebView() }, 250)
    webView.postDelayed({ pushSafeInsetsToWebView() }, 900)
  }

  override fun onWindowFocusChanged(hasFocus: Boolean) {
    super.onWindowFocusChanged(hasFocus)
    if (hasFocus) {
      pushSafeInsetsToWebView()
    }
  }

  private fun pushSafeInsetsToWebView() {
    val wv = appWebView ?: return
    val js = String.format(
      java.util.Locale.US,
      "(function(){var s=document.documentElement&&document.documentElement.style;if(!s)return;" +
        "s.setProperty('--safe-top','%.1fpx');" +
        "s.setProperty('--safe-bottom','%.1fpx');" +
        "s.setProperty('--safe-left','%.1fpx');" +
        "s.setProperty('--safe-right','%.1fpx');" +
        "window.dispatchEvent(new Event('resize'));})();",
      insetTopCss,
      insetBottomCss,
      insetLeftCss,
      insetRightCss
    )
    wv.post { wv.evaluateJavascript(js, null) }
  }
}
