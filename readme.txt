=== Freemius Lite SDK ===
Contributors:      bplugins
Tags:              sdk, opt-in, freemius, gutenberg, block
Requires at least: 6.0
Tested up to:      7.2
Requires PHP:      7.4
Stable tag:        2.3.5
License:           GPL-2.0-or-later
License URI:       https://www.gnu.org/licenses/gpl-2.0.html

A lightweight Freemius-compatible opt-in SDK for WordPress Gutenberg block plugins.

== Description ==

Freemius Lite is a drop-in SDK that provides a Freemius-compatible user opt-in and consent flow for WordPress block plugins. It handles:

* **Opt-in consent form** — Full-page form shown on first activation.
* **Opt-in / Opt-out modal** — Accessible from the Plugins page action links.
* **Admin notices** — Activation-pending email confirmation notices.
* **Lifecycle events** — Plugin activation and deactivation tracking (only after explicit user consent).
* **Permission management** — Granular control over communication, diagnostic, and extension tracking.

**No data is ever sent to external servers before the user explicitly opts in.**

If the full Freemius SDK is detected (`fs_dynamic_init` exists), Freemius Lite defers to it automatically.

= Third-Party Services =

This SDK communicates with the following external services **only after the user explicitly opts in** via the consent form:

1. **bPlugins Middleware API** (`https://api.bplugins.com/wp-json/freemius/v1/middleware/`)
   Used for: Plugin activation/deactivation events and permission updates.
   Sent data: Site URL, WordPress version, PHP version, plugin version, locale, site title, and an anonymous site identifier.
   Privacy policy: [https://bplugins.com/privacy-policy](https://bplugins.com/privacy-policy)

2. **Freemius Opt-In Service** (`https://wp.freemius.com/action/service/user/install/`)
   Used for: Processing user opt-in form submissions.
   Sent data: User name, email, site URL, plugin slug/version, and WordPress environment info.
   Privacy policy: [https://freemius.com/privacy/](https://freemius.com/privacy/)
   Terms of service: [https://freemius.com/terms/](https://freemius.com/terms/)

The opt-in screen uses only local images, so opening it contacts no other site.

== Installation ==

Freemius Lite is not installed as a standalone plugin. It is bundled inside your block plugin as an SDK.

= Step 1 — Add the SDK =

Download the SDK zip from the releases and extract it into your plugin root:

`
your-plugin/
├── freemius-lite/
│   ├── build/
│   ├── inc/
│   │   └── FreemiusAdmin.php
│   ├── index.php
│   └── start.php
├── your-plugin.php
└── ...
`

= Step 2 — Bootstrap in PHP =

In your main plugin file, require and initialize the SDK:

`
if ( ! function_exists( 'your_prefix_fs' ) ) {
    function your_prefix_fs() {
        require_once plugin_dir_path( __FILE__ ) . 'freemius-lite/start.php';
        return fs_lite_dynamic_init( array(
            'id'         => '12345',
            'slug'       => 'your-plugin-slug',
            'public_key' => 'pk_xxxxxxxxxxxxxxxxxxxxxxx',
            'prefix'     => 'your_prefix',
            '__FILE__'   => __FILE__,
            'menu'       => array(
                'first-path' => 'options-general.php?page=your-settings',
            ),
        ) );
    }
    your_prefix_fs();
}
`

= Configuration Parameters =

* **id** (required) — Your Freemius plugin ID.
* **slug** (required) — Your plugin slug (must match the plugin directory name).
* **public_key** (required) — Your Freemius public key.
* **prefix** (optional) — Prefix for options and DOM elements. Defaults to slug.
* **__FILE__** (required) — The main plugin file path. Pass `__FILE__`.
* **menu.first-path** (optional) — Admin page to redirect to after opt-in. Defaults to `plugins.php`.

= Step 3 — Premium Feature Gating (PHP) =

`
$fs = your_prefix_fs();

if ( $fs->can_use_premium_feature() ) {
    // Premium-only code.
}
`

Note: In Freemius Lite, `can_use_premium_feature()` always returns `false`. This is intentional — the Lite SDK provides API compatibility so your code works with both Freemius and Freemius Lite without changes. When the full Freemius SDK is active, it takes over and returns the real license status.

= Step 4 — Free and Pro plugins =

`set_basename()` and `uninstall_plugin()` exist for API compatibility with the full Freemius SDK but do nothing: the SDK never deactivates plugins. When the Pro version is active, let the free plugin stay idle instead.

= Step 5 — Uninstall =

Deleting the plugin removes what the SDK stored for it (its entries in `fs_lite_accounts`, its `{slug}-redirect` option and `{slug}-activation-redirect` transient). A plugin with an `uninstall.php` calls the SDK there, before any early return:

`require_once __DIR__ . '/vendor/freemius-lite/inc/Uninstall.php';`
`fs_lite_uninstall( 'your-freemius-slug' );`

== Frequently Asked Questions ==

= Does this SDK send data without user consent? =

No. All remote API calls are gated behind explicit user opt-in. The lifecycle hooks (activation/deactivation) only fire after the user has submitted the consent form. This complies with WordPress.org Plugin Guidelines 7 and 9.

= What happens if the full Freemius SDK is also present? =

`fs_lite_dynamic_init()` checks for `fs_dynamic_init()` first. If the full Freemius SDK is active, it delegates to it and Freemius Lite does nothing.

= What PHP versions are supported? =

PHP 7.4 through 8.5.

= What WordPress versions are supported? =

WordPress 6.0 through 7.2.

= Can I use this with non-block plugins? =

Yes. The SDK works with any WordPress plugin. The React-based opt-in form and modal are rendered via `wp-scripts` and only require `react`, `react-dom`, and `wp-util` as dependencies — all of which are available in the WordPress admin since WordPress 5.0+.

= What is the `fs_lite_unique_id` option? =

An anonymous site identifier (MD5 hash) used to track activation/deactivation events. It contains no personally identifiable information. Since 2.3.0 the SDK no longer reads or deletes the generic `unique_id` option.

== Changelog ==

= 2.3.5 =
* Security: The opt-in stores only the fields the SDK uses, each checked first: the ids, keys, email address and name of the Freemius user, and the id and keys of the site. Anything else in the API's answer or in the request is dropped.
* Security: The "check your email" notice is stored with its known fields only.
* Fix: The "check your email" notice can be closed as soon as it shows, and closing it is remembered. The close button used to work only after two seconds, and its request carried the notice text.

= 2.3.4 =
* Fix: After "Allow & Continue", Freemius sends the admin back to the opt-in page WordPress registered, which is named after the plugin's folder. It used the Freemius slug, so when the two differed (a Pro folder, a renamed folder) the admin got "The requested page does not exist".
* Privacy: The opt-in screen says that, after opting in, the plugin's updates go to Freemius through the bPlugins server (api.bplugins.com), and links to the bPlugins privacy policy. "Terms of Service" links to the Freemius terms.
* Privacy: The opt-in screen gets only the settings it uses. It no longer receives the plugin file's server path.
* Fix: The opt-in sends the real SDK version and the site's language. It sent 2.5.12 and en-US.
* Fix: The screens no longer say uninstalls are reported; the SDK reports activation and deactivation only.
* Fix: `uninstall_plugin()` does nothing. It deactivated the plugin that first defined `{prefix}_fs()`.
* Fix: Activation and deactivation events wait at most 5 seconds for the bPlugins server (were 30).
* Cleanup: Two options that are never written are no longer read.
* Fix: The opt-in screen no longer lists "View Plugins & Themes List", and the opt-in tells Freemius that permission is off: the SDK never sends that list.
* Fix: Opting out in the permissions window takes effect on the site at once, even when the bPlugins server cannot be reached; the server is told afterwards.
* New: Deleting a plugin removes the SDK's data for it. A plugin with an uninstall.php calls `fs_lite_uninstall( $slug )` there.

= 2.3.3 =
* Security: The opt-in response sends the browser only the admin URL and the page to open next. It no longer includes the stored accounts, which hold the secret keys of every plugin using the SDK.
* Fix: The "Opt In" / "Opt Out" link uses no text domain of its own, so Plugin Check no longer reports a text-domain mismatch in the plugin that bundles the SDK.
* Fix: The missing-setting error message is escaped.

= 2.3.2 =
* Fix: The SDK version sent to the API (`sdk_version` / `sdk_ver`) is the real version. It still said 2.2.0.

= 2.3.1 =
* Fix: The opt-in page is registered without a parent menu. It was registered under a parent named `welcome`, so a plugin with a `welcome` menu showed it there and its scripts stopped loading.
* Fix: The opt-in page has a browser title, so PHP 8.1+ no longer logs a strip_tags() deprecation on it.

= 2.3.0 =
* Security: An opt-in return link without this site's nonce is no longer completed automatically; the admin confirms first and nothing is stored until then. Returned ids and keys are checked before they are stored.
* Fix: `set_basename()` no longer deactivates plugins.
* Fix: No fatal error when deleting a plugin whose uninstall callback was registered by the full Freemius SDK while only Freemius Lite is loaded.
* Fix: The opt-in redirect happens once after a single activation; never after bulk or network activation, AJAX or cron.
* Fix: The opt-in screen loads no remote images. New optional `icon` setting.
* Fix: Inline script added with `wp_add_inline_script()`; notice markup only while a notice is pending; opt-in script on the Plugins screen only after an opt-in.
* Fix: Asset versions no longer use `time()`.
* Fix: The generic `unique_id` option is no longer read or deleted.
* Fix: Prefixed CSS names; unused `.button-primary.warn` rules removed.
* Compatibility: Versioned script handles and new JS handler names, so older bundled copies keep their own scripts.

= 2.2.0 =
* Security: Secret keys are no longer exposed in AJAX responses.
* Security: Nonce actions scoped per plugin ID to prevent cross-plugin validation.
* Security: AJAX action `fs_init` namespaced to `fs_lite_init_{id}`.
* Compatibility: PHP 7.4+ support (removed `private const`).
* Compatibility: React 18 `createRoot` API (removed deprecated `render`).
* Fix: `class_exists` guard on `FreemiusLiteAdmin` prevents fatal errors with multiple SDK instances.
* Fix: `fs_lite_dynamic_init` return type removed for Freemius SDK interop.
* Fix: `unique_id` option renamed to `fs_lite_unique_id` with automatic migration.
* Fix: `useWPAjax` hook — moved guard inside callback to comply with React Rules of Hooks.
* Fix: Query parameter parsing rewritten with `URLSearchParams`.
* Improvement: Capability check reordered before option read in redirect handler.

= 0.1.0 =
* Initial release.


= Freemius Lite SDK =

* **Source:** [https://bplugins.com/](https://bplugins.com/)
* **GitHub:** [https://github.com/bPlugins/freemius-lite-sdk](https://github.com/bPlugins/freemius-lite-sdk)
* **License:** GPL-2.0-or-later – [https://www.gnu.org/licenses/gpl-2.0.html](https://www.gnu.org/licenses/gpl-2.0.html)
* **Purpose:** Provides an opt-in consent form for usage tracking and analytics to help improve the plugin. No data is sent before explicit user consent.
* **External Services:** Communicates with `api.bplugins.com` (activation events) and `wp.freemius.com` (opt-in processing) only after user opt-in. See [bPlugins Privacy Policy](https://bplugins.com/privacy-policy) and [Freemius Privacy Policy](https://freemius.com/privacy/).
