# Freemius Lite SDK

A lightweight, Freemius-compatible opt-in SDK for WordPress Gutenberg block plugins.

[![License: GPL v2+](https://img.shields.io/badge/License-GPL%20v2%2B-blue.svg)](LICENSE.md)
[![PHP](https://img.shields.io/badge/PHP-7.4%2B-777BB4.svg)](https://www.php.net/)
[![WordPress](https://img.shields.io/badge/WordPress-6.0%2B-21759B.svg)](https://wordpress.org/)

---

## Overview

**Freemius Lite** is a drop-in SDK that provides a Freemius-compatible user opt-in and consent flow for WordPress block plugins. It is designed for plugin authors who want a clean, privacy-first opt-in experience without the full weight of the Freemius SDK — while remaining API-compatible so you can upgrade to the full Freemius SDK at any time without code changes.

### Features

- **Opt-in consent form** — Full-page form shown on first activation.
- **Opt-in / Opt-out modal** — Accessible from the Plugins page action links.
- **Admin notices** — Activation-pending email confirmation notices.
- **Lifecycle events** — Plugin activation and deactivation tracking (only after explicit user consent).
- **Permission management** — Granular control over communication, diagnostic, and extension tracking.
- **Freemius SDK interop** — Automatically defers to the full Freemius SDK when present.

> **No data is ever sent to external servers before the user explicitly opts in.**

---

## Installation

Freemius Lite is not installed as a standalone plugin — it is bundled inside your block plugin as an SDK.

### Step 1 — Add the SDK

Download the latest SDK zip from the [releases page](https://github.com/bPlugins/freemius-lite-sdk/releases) (or `zip/freemius-lite.zip` in this repo) and extract it into your plugin root:

```
your-plugin/
├── freemius-lite/
│   ├── build/
│   ├── inc/
│   │   └── FreemiusAdmin.php
│   ├── index.php
│   └── start.php
├── your-plugin.php
└── ...
```

### Step 2 — Bootstrap in PHP

In your main plugin file, require and initialize the SDK:

```php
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
```

#### Configuration Parameters

| Parameter         | Required | Description                                                                  |
| ----------------- | -------- | ---------------------------------------------------------------------------- |
| `id`              | Yes      | Your Freemius plugin ID.                                                     |
| `slug`            | Yes      | Your plugin slug (must match the plugin directory name).                     |
| `public_key`      | Yes      | Your Freemius public key.                                                    |
| `__FILE__`        | Yes      | The main plugin file path. Pass `__FILE__`.                                  |
| `prefix`          | No       | Prefix for options and DOM elements. Defaults to `slug`.                     |
| `menu.first-path` | No       | Admin page to redirect to after opt-in. Defaults to `plugins.php`.           |
| `icon`            | No       | URL of a plugin icon bundled with your plugin, shown on the opt-in screen. Without it a generic icon is shown. Never use a remote image: the screen must load nothing from other sites before consent. |

### Step 3 — Premium Feature Gating

```php
$fs = your_prefix_fs();

if ( $fs->can_use_premium_feature() ) {
    // Premium-only code.
}
```

> **Note:** In Freemius Lite, `can_use_premium_feature()` always returns `false`. This is intentional — the Lite SDK provides API compatibility so your code works with both Freemius and Freemius Lite without changes. When the full Freemius SDK is active, it takes over and returns the real license status.

### Step 4 — Free and Pro plugins

`set_basename()` and `uninstall_plugin()` exist for API compatibility with the full Freemius SDK but do nothing: the SDK never deactivates plugins (WordPress.org guideline 11). When the Pro version is active, let the free plugin stay idle instead, for example:

```php
if ( function_exists( 'your_prefix_fs' ) ) {
    // The Pro version is active and provides everything; this copy stays idle.
} else {
    // Load the free plugin.
}
```

### Step 5 — Uninstall

Deleting the plugin removes what the SDK stored for it: its entries in `fs_lite_accounts`, its `{slug}-redirect` option and `{slug}-activation-redirect` transient (and `fs_lite_accounts` and `fs_lite_unique_id` once no plugin's data is left). Nothing is sent anywhere.

Without an `uninstall.php` this needs nothing from you. With one, WordPress runs only that file, so call the SDK there, before any early `return`:

```php
require_once __DIR__ . '/vendor/freemius-lite/inc/Uninstall.php';
fs_lite_uninstall( 'your-freemius-slug' );
```

---

## Third-Party Services

This SDK communicates with the following external services **only after the user explicitly opts in** via the consent form:

### 1. bPlugins Middleware API

- **Endpoint:** `https://api.bplugins.com/wp-json/freemius/v1/middleware/`
- **Used for:** Plugin activation/deactivation events and permission updates.
- **Sent data:** Site URL, WordPress version, PHP version, plugin version, locale, site title, and an anonymous site identifier.
- **Privacy policy:** [https://bplugins.com/privacy-policy](https://bplugins.com/privacy-policy)

### 2. Freemius Opt-In Service

- **Endpoint:** `https://wp.freemius.com/action/service/user/install/`
- **Used for:** Processing user opt-in form submissions.
- **Sent data:** User name, email, site URL, plugin slug/version, and WordPress environment info.
- **Privacy policy:** [https://freemius.com/privacy/](https://freemius.com/privacy/)
- **Terms of service:** [https://freemius.com/terms/](https://freemius.com/terms/)

The opt-in screen uses only local images (dashicons and the optional `icon` from your plugin), so opening it contacts no other site.

---

## Frequently Asked Questions

### Does this SDK send data without user consent?

No. All remote API calls are gated behind explicit user opt-in. The lifecycle hooks (activation/deactivation) only fire after the user has submitted the consent form. This complies with WordPress.org Plugin Guidelines 7 and 9.

### What happens if the full Freemius SDK is also present?

`fs_lite_dynamic_init()` checks for `fs_dynamic_init()` first. If the full Freemius SDK is active, it delegates to it and Freemius Lite does nothing.

### What PHP versions are supported?

PHP 7.4 through 8.5.

### What WordPress versions are supported?

WordPress 6.0 through 7.2.

### Can I use this with non-block plugins?

Yes. The SDK works with any WordPress plugin. The React-based opt-in form and modal are rendered via `wp-scripts` and only require `react`, `react-dom`, and `wp-util` as dependencies — all of which are available in the WordPress admin since WordPress 5.0+.

### What is the `fs_lite_unique_id` option?

An anonymous site identifier (MD5 hash) used to track activation/deactivation events. It contains no personally identifiable information. Since 2.3.0 the SDK no longer reads or deletes the generic `unique_id` option, which may belong to another plugin.

---

## Development

### Prerequisites

- Node.js 20.19+
- PHP 7.4+
- WordPress 6.0+

### Build Commands

```bash
# Install dependencies
npm install

# Build production assets
npm run build

# Watch mode for development
npm run start

# Format code
npm run format

# Lint JavaScript / CSS
npm run lint:js
npm run lint:css

# Package the SDK zip
npm run zip
```

The build output is placed in the `build/` directory and the distributable zip in `zip/freemius-lite.zip`.

---

## Changelog

### 2.3.5

- **Security:** The opt-in stores only the fields the SDK uses, each checked first: the ids, keys, email address and name of the Freemius user, and the id and keys of the site. Anything else in the API's answer or in the request is dropped.
- **Security:** The "check your email" notice is stored with its known fields only.
- **Fix:** The "check your email" notice can be closed as soon as it shows, and closing it is remembered. The close button used to work only after two seconds, and its request carried the notice text.

### 2.3.4

- **Fix:** After "Allow & Continue", Freemius sends the admin back to the opt-in page WordPress registered, which is named after the plugin's folder. It used the Freemius slug, so when the two differed (a Pro folder, a renamed folder) the admin got "The requested page does not exist".
- **Privacy:** The opt-in screen says that, after opting in, the plugin's updates go to Freemius through the bPlugins server (api.bplugins.com), and links to the bPlugins privacy policy. "Terms of Service" links to the Freemius terms.
- **Privacy:** The opt-in screen gets only the settings it uses (id, slug, public key, menu, icon). It no longer receives the plugin file's server path.
- **Fix:** The opt-in sends the real SDK version and the site's language. It sent 2.5.12 and en-US.
- **Fix:** The screens no longer say uninstalls are reported; the SDK reports activation and deactivation only.
- **Fix:** `uninstall_plugin()` does nothing. It deactivated the plugin that first defined `{prefix}_fs()`; the readme example no longer calls it.
- **Fix:** Activation and deactivation events wait at most 5 seconds for the bPlugins server (were 30).
- **Cleanup:** Two options that are never written (`{prefix}-opt_in`, `{prefix}-marketing-allowed`) are no longer read.
- **Fix:** The opt-in screen no longer lists "View Plugins & Themes List", and the opt-in tells Freemius that permission is off (`is_extensions_tracking_allowed=0`): the SDK never sends that list. The Opt Out modal drops its Extensions toggle.
- **Fix:** Opting out in the permissions window takes effect on the site at once, even when the bPlugins server cannot be reached; the server is told afterwards. It used to wait for the server's answer and, without one, left tracking on without an error. Only the `user` and `site` permissions are accepted, and the site address is encoded in the requests' query strings.
- **New:** Deleting a plugin removes the SDK's data for it (see Step 5). A plugin with an `uninstall.php` calls `fs_lite_uninstall( $slug )` there.

### 2.3.3

- **Security:** The opt-in response sends the browser only the admin URL and the page to open next. It no longer includes the stored accounts, which hold the secret keys of every plugin using the SDK.
- **Fix:** The "Opt In" / "Opt Out" link uses no text domain of its own, so Plugin Check no longer reports a text-domain mismatch in the plugin that bundles the SDK.
- **Fix:** The missing-setting error message is escaped.

### 2.3.2

- **Fix:** The SDK version sent to the API (`sdk_version` / `sdk_ver`) is the real version. It still said 2.2.0.

### 2.3.1

- **Fix:** The opt-in page is registered without a parent menu. It was registered under a parent named `welcome`, so a plugin with a `welcome` menu showed it there and its scripts stopped loading.
- **Fix:** The opt-in page has a browser title, so PHP 8.1+ no longer logs a `strip_tags()` deprecation on it.

### 2.3.0

- **Security:** An opt-in return link without this site's nonce (made on the opt-in screen) is no longer completed automatically. The admin is asked to confirm, and nothing is stored until they do. The returned ids and keys are checked before they are stored.
- **Fix:** `set_basename()` no longer deactivates plugins; it does nothing.
- **Fix:** Deleting a plugin no longer ends in a fatal error when the full Freemius SDK registered its uninstall callback for it earlier (for example while its Pro version was active) and only Freemius Lite is loaded now.
- **Fix:** The opt-in redirect happens once, right after the plugin is activated on its own. Never after a bulk or network activation, never on AJAX or cron requests.
- **Fix:** The opt-in screen loads no images from other sites before consent: the WordPress.org icon and the Freemius logo are replaced by local icons. New optional `icon` setting.
- **Fix:** The inline script is attached to the SDK script with `wp_add_inline_script()` and only printed where that script loads; the admin notice markup is printed only while a notice is pending.
- **Fix:** The opt-in script loads on the Plugins screen only after an opt-in (for the permissions modal).
- **Fix:** Asset versions are the SDK version, not `time()`; the plugin version sent after opt-in is the real one, also on localhost and during activation.
- **Fix:** The generic `unique_id` option is no longer read or deleted.
- **Fix:** CSS names prefixed (`fs-lite-simple-loader`, `fs-lite-spin`); the unused `.button-primary.warn` rules are removed.
- **Compatibility:** Script handles carry the SDK version (`fs-lite-opt-in-2.3.0`) and the JS handlers are `fsLiteOptInHandler` / `fsLiteNoticeHandler`, so plugins bundling an older copy (which use `bsdk-opt-in` / `bsdkOptInFormHandler`) keep their own scripts.

### 2.2.0

- **Security:** Secret keys are no longer exposed in AJAX responses.
- **Security:** Nonce actions scoped per plugin ID to prevent cross-plugin validation.
- **Security:** AJAX action `fs_init` namespaced to `fs_lite_init_{id}`.
- **Compatibility:** PHP 7.4+ support (removed `private const`).
- **Compatibility:** React 18 `createRoot` API (removed deprecated `render`).
- **Fix:** `class_exists` guard on `FreemiusLiteAdmin` prevents fatal errors with multiple SDK instances.
- **Fix:** `fs_lite_dynamic_init` return type removed for Freemius SDK interop.
- **Fix:** `unique_id` option renamed to `fs_lite_unique_id` with automatic migration.
- **Fix:** `useWPAjax` hook — moved guard inside callback to comply with React Rules of Hooks.
- **Fix:** Query parameter parsing rewritten with `URLSearchParams`.
- **Improvement:** Capability check reordered before option read in redirect handler.

### 0.1.0

- Initial release.

---

## Contributing

Issues and pull requests are welcome on [GitHub](https://github.com/bPlugins/freemius-lite-sdk).

## License

Licensed under the **GNU General Public License v2.0 or later**. See [LICENSE.md](LICENSE.md) for details.

## Links

- **Source:** [https://bplugins.com/](https://bplugins.com/)
- **GitHub:** [https://github.com/bPlugins/freemius-lite-sdk](https://github.com/bPlugins/freemius-lite-sdk)
- **Freemius:** [https://freemius.com/](https://freemius.com/)
