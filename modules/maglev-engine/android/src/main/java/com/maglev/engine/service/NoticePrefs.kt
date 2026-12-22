package com.maglev.engine.service

import android.content.Context

/**
 * The Downloads in notifications setting, kept where the poll reads it with no JS running (after Android restarts the
 * service). The app sends it in the governance payload; a key missing from that payload leaves the saved value alone.
 */
object NoticePrefs {
    const val SUMMARY = "summary"
    const val EACH = "each"
    private const val KEY_MODE = "downloadNotices"
    const val ALERT_FINISHED = "noticeFinished"
    const val ALERT_ERRORS = "noticeErrors"
    const val ALERT_FEEDS = "noticeFeeds"
    const val ALERT_STORAGE = "noticeStorage"
    const val ALERT_REMINDERS = "noticeReminders"
    private val ALERT_KEYS = listOf(ALERT_FINISHED, ALERT_ERRORS, ALERT_FEEDS, ALERT_STORAGE, ALERT_REMINDERS)

    private fun prefs(c: Context) = c.applicationContext.getSharedPreferences(NoticeFollow.SETTINGS_PREFS, Context.MODE_PRIVATE)

    fun save(c: Context, rules: Map<String, Any?>) {
        val e = prefs(c).edit()
        if (rules.containsKey(KEY_MODE)) e.putString(KEY_MODE, modeOf(rules[KEY_MODE]))
        if (rules.containsKey(NoticeFollow.KEY_BIG_OWN)) e.putBoolean(NoticeFollow.KEY_BIG_OWN, rules[NoticeFollow.KEY_BIG_OWN] == true)
        for (k in ALERT_KEYS) if (rules.containsKey(k)) e.putBoolean(k, rules[k] != false)
        e.apply()
    }

    /** Whether an alert kind may be posted. Every kind is on until the person turns it off. */
    fun alertOn(c: Context, key: String): Boolean = prefs(c).getBoolean(key, true)

    /** Anything but "each" is One summary, the default. */
    fun modeOf(v: Any?): String = if (v == EACH) EACH else SUMMARY

    /** True with One per download chosen. */
    fun eachDownload(c: Context): Boolean = prefs(c).getString(KEY_MODE, SUMMARY) == EACH
}
