import { useEffect, useRef } from "react";
import { AudioWaveform, X, RotateCcw, SlidersHorizontal, Eye, ListChecks, Download, Wifi } from "lucide-react";
import { TRANSCRIPTION_LANGUAGES, TRANSCRIPTION_MODEL } from "../utils/transcriptionSettings";

const colorGroups = [
  {
    title: "Video",
    textKey: "videoTextColor",
    backgroundKey: "videoBackgroundColor",
  },
  {
    title: "Audio",
    textKey: "audioTextColor",
    backgroundKey: "audioBackgroundColor",
  },
];

function contrastRatio(hexA, hexB) {
  function luminance(hex) {
    const channels = hex.slice(1).match(/.{2}/g).map((channel) => parseInt(channel, 16) / 255);
    const [r, g, b] = channels.map((channel) => (
      channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    ));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  const values = [luminance(hexA), luminance(hexB)].sort((a, b) => b - a);
  return (values[0] + 0.05) / (values[1] + 0.05);
}

function PreferenceToggle({ label, description, checked, onChange }) {
  return (
    <label className="settings-toggle">
      <span className="settings-toggle-copy">
        <span className="setting-label">{label}</span>
        <span className="setting-help">{description}</span>
      </span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="settings-checkbox"
        aria-label={label}
      />
      <span className={`toggle-state ${checked ? "is-on" : "is-off"}`} aria-hidden="true">
        {checked ? "ON" : "OFF"}
      </span>
    </label>
  );
}

export default function AppSettingsDialog({
  preferences,
  updatePreference,
  onChangeUiStyle,
  transcriptionSettings,
  onOpenTranscription,
  onResetTranscription,
  currentBackendUrl,
  onConfigureBackend,
  onResetAll,
  onClose,
}) {
  const { preview, editor, export: exportSettings } = preferences;
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const language = TRANSCRIPTION_LANGUAGES.find(({ value }) => value === transcriptionSettings.language)?.label
    || transcriptionSettings.language;

  useEffect(() => {
    const previousFocus = document.activeElement;
    const focusableSelector = "button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])";
    const firstFocusable = dialogRef.current?.querySelector(focusableSelector);
    firstFocusable?.focus();

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab") return;
      const focusable = [...(dialogRef.current?.querySelectorAll(focusableSelector) || [])];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, []);

  return (
    <div className="app-settings-overlay" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section ref={dialogRef} className="app-settings-dialog" role="dialog" aria-modal="true" aria-labelledby="app-settings-title">
        <header className="app-settings-header">
          <div className="app-settings-title-wrap">
            <span className="brand-mark connection-brand-mark app-settings-mark p-2"><AudioWaveform size={22} aria-hidden="true" /></span>
            <div>
              <p className="app-settings-brand-name">Subtitle Lab</p>
              <h2 id="app-settings-title">Settings</h2>
            </div>
          </div>
          <button type="button" className="icon-button" onClick={onClose} aria-label="Tutup pengaturan">
            <X size={18} aria-hidden="true" />
          </button>
        </header>

        <div className="app-settings-content">
          <section className="app-settings-section ui-style-section" aria-labelledby="ui-style-title">
            <div className="app-settings-section-heading">
              <SlidersHorizontal size={19} aria-hidden="true" />
              <div>
                <h3 id="ui-style-title">Gaya UI</h3>
                <p>Pilih tampilan Subtitle Lab. Pilihan tersimpan di perangkat ini.</p>
              </div>
            </div>
            <div className="ui-style-options" role="group" aria-labelledby="ui-style-title">
              <button
                type="button"
                className={`ui-style-option${preferences.uiStyle === "neubrutalism" ? " is-selected" : ""}`}
                aria-pressed={preferences.uiStyle === "neubrutalism"}
                onClick={() => onChangeUiStyle("neubrutalism")}
              >
                <span className="ui-style-sample ui-style-sample-neubrutalism" aria-hidden="true">
                  <span className="ui-style-sample-bar" />
                  <span className="ui-style-sample-card" />
                  <span className="ui-style-sample-action" />
                </span>
                <span className="ui-style-option-copy">
                  <strong>Neubrutalism</strong>
                  <span>Border tebal, warna cerah, bayangan keras.</span>
                </span>
              </button>
              <button
                type="button"
                className={`ui-style-option${preferences.uiStyle === "swiss-modernism" ? " is-selected" : ""}`}
                aria-pressed={preferences.uiStyle === "swiss-modernism"}
                onClick={() => onChangeUiStyle("swiss-modernism")}
              >
                <span className="ui-style-sample ui-style-sample-swiss" aria-hidden="true">
                  <span className="ui-style-sample-bar" />
                  <span className="ui-style-sample-card" />
                  <span className="ui-style-sample-action" />
                </span>
                <span className="ui-style-option-copy">
                  <strong>Swiss Modernism 2.0</strong>
                  <span>Grid modular, aturan tipis, aksen merah.</span>
                </span>
              </button>
              <button
                type="button"
                className={`ui-style-option${preferences.uiStyle === "cyberpunk" ? " is-selected" : ""}`}
                aria-pressed={preferences.uiStyle === "cyberpunk"}
                onClick={() => onChangeUiStyle("cyberpunk")}
              >
                <span className="ui-style-sample ui-style-sample-cyberpunk" aria-hidden="true">
                  <span className="ui-style-sample-bar" />
                  <span className="ui-style-sample-card" />
                  <span className="ui-style-sample-action" />
                </span>
                <span className="ui-style-option-copy">
                  <strong>Cyberpunk</strong>
                  <span>Dark mode, warna neon, aksen terminal.</span>
                </span>
              </button>
            </div>
          </section>

          <section className="app-settings-section" aria-labelledby="preview-settings-title">
            <div className="app-settings-section-heading">
              <Eye size={19} aria-hidden="true" />
              <div>
                <h3 id="preview-settings-title">Tampilan subtitle preview</h3>
                <p>Atur tampilan caption di atas media.</p>
              </div>
            </div>

            <div className="app-settings-fields">
              <div className="setting-field">
                <div className="setting-value-row">
                  <label htmlFor="preview-font-size" className="setting-label">Ukuran teks</label>
                  <output htmlFor="preview-font-size" className="setting-value">{preview.fontSize} px</output>
                </div>
                <input id="preview-font-size" type="range" min="16" max="48" step="1" value={preview.fontSize}
                  onChange={(event) => updatePreference("preview", "fontSize", Number(event.target.value))}
                  className="setting-range mt-3 w-full" />
              </div>

              <div className="setting-field">
                <label htmlFor="preview-position" className="setting-label">Posisi subtitle</label>
                <select id="preview-position" value={preview.position}
                  onChange={(event) => updatePreference("preview", "position", event.target.value)}
                  className="nb-control setting-control w-full p-3 text-sm">
                  <option value="top">Atas</option>
                  <option value="middle">Tengah</option>
                  <option value="bottom">Bawah</option>
                </select>
              </div>

              <div className="setting-field">
                <div className="setting-value-row">
                  <label htmlFor="preview-width" className="setting-label">Lebar baris maksimum</label>
                  <output htmlFor="preview-width" className="setting-value">{preview.maxWidth}%</output>
                </div>
                <input id="preview-width" type="range" min="40" max="100" step="5" value={preview.maxWidth}
                  onChange={(event) => updatePreference("preview", "maxWidth", Number(event.target.value))}
                  className="setting-range mt-3 w-full" />
              </div>

              <div className="preview-color-groups">
                {colorGroups.map(({ title, textKey, backgroundKey }) => {
                  const meetsContrast = contrastRatio(preview[textKey], preview[backgroundKey]) >= 4.5;
                  return (
                    <fieldset className="preview-color-group" key={title}>
                      <legend>{title}</legend>
                      <label className="color-setting">
                        <span>Warna teks</span>
                        <input type="color" value={preview[textKey]} aria-label={`Warna teks subtitle ${title.toLowerCase()}`}
                          onChange={(event) => updatePreference("preview", textKey, event.target.value)} />
                        <code>{preview[textKey].toUpperCase()}</code>
                      </label>
                      <label className="color-setting">
                        <span>Warna latar</span>
                        <input type="color" value={preview[backgroundKey]} aria-label={`Warna latar subtitle ${title.toLowerCase()}`}
                          onChange={(event) => updatePreference("preview", backgroundKey, event.target.value)} />
                        <code>{preview[backgroundKey].toUpperCase()}</code>
                      </label>
                      {!meetsContrast && <p className="setting-help color-contrast-warning" role="status" aria-live="polite">Kontras kurang dari WCAG AA (4.5:1). Pilih warna teks yang lebih kontras.</p>}
                    </fieldset>
                  );
                })}
              </div>
              <p className="setting-help">Bayangan caption tetap kuning, sesuai tampilan Subtitle Lab.</p>
            </div>
          </section>

          <section className="app-settings-section" aria-labelledby="editor-settings-title">
            <div className="app-settings-section-heading">
              <ListChecks size={19} aria-hidden="true" />
              <div>
                <h3 id="editor-settings-title">Editor subtitle</h3>
                <p>Preferensi berlaku saat audio atau video diputar.</p>
              </div>
            </div>
            <div className="settings-toggles app-settings-fields">
              <PreferenceToggle label="Scroll otomatis ke segmen aktif"
                description="Editor mengikuti subtitle yang sedang diputar."
                checked={editor.autoScrollActive}
                onChange={(value) => updatePreference("editor", "autoScrollActive", value)} />
              <PreferenceToggle label="Sorot segmen aktif"
                description="Tandai baris subtitle yang sedang terdengar."
                checked={editor.highlightActiveSegment}
                onChange={(value) => updatePreference("editor", "highlightActiveSegment", value)} />
            </div>
          </section>

          <section className="app-settings-section" aria-labelledby="transcription-preferences-title">
            <div className="app-settings-section-heading">
              <SlidersHorizontal size={19} aria-hidden="true" />
              <div>
                <h3 id="transcription-preferences-title">Preferensi transkripsi</h3>
                <p>Bahasa dan parameter terakhir tersimpan otomatis di browser.</p>
              </div>
            </div>
            <div className="transcription-summary">
              <div><span>Model</span><strong>{TRANSCRIPTION_MODEL}</strong></div>
              <div><span>Bahasa</span><strong>{language}</strong></div>
              <div><span>Beam size</span><strong>{transcriptionSettings.beamSize}</strong></div>
              <div><span>Word timestamps</span><strong>{transcriptionSettings.wordTimestamps ? "Aktif" : "Nonaktif"}</strong></div>
              <div><span>VAD filter</span><strong>{transcriptionSettings.vadFilter ? "Aktif" : "Nonaktif"}</strong></div>
              <div><span>Karakter / durasi maks.</span><strong>{transcriptionSettings.maxChars} · {transcriptionSettings.maxDuration}s</strong></div>
            </div>
            <div className="app-settings-inline-actions">
              <button type="button" className="nb-button nb-button-blue px-3 py-2 text-sm" onClick={onOpenTranscription}>Ubah pengaturan</button>
              <button type="button" className="nb-button nb-button-yellow inline-flex items-center gap-2 px-3 py-2 text-sm" onClick={onResetTranscription}>
                <RotateCcw size={15} aria-hidden="true" /> Reset transkripsi
              </button>
            </div>
          </section>

          <section className="app-settings-section" aria-labelledby="export-settings-title">
            <div className="app-settings-section-heading">
              <Download size={19} aria-hidden="true" />
              <div>
                <h3 id="export-settings-title">Ekspor</h3>
                <p>Nama dasar tanpa ekstensi; format pilihan ditampilkan lebih dulu.</p>
              </div>
            </div>
            <div className="app-settings-fields export-settings-fields">
              <div className="setting-field">
                <label htmlFor="export-filename" className="setting-label">Nama file default</label>
                <input id="export-filename" type="text" maxLength={80} value={exportSettings.fileName}
                  onChange={(event) => updatePreference("export", "fileName", event.target.value)}
                  className="nb-control setting-control w-full p-3 text-sm" placeholder="subtitles" />
                <p className="setting-help">Ekstensi .srt atau .vtt akan ditambahkan otomatis.</p>
              </div>
              <div className="setting-field">
                <label htmlFor="export-format" className="setting-label">Format default</label>
                <select id="export-format" value={exportSettings.format}
                  onChange={(event) => updatePreference("export", "format", event.target.value)}
                  className="nb-control setting-control w-full p-3 text-sm">
                  <option value="srt">SRT</option>
                  <option value="vtt">VTT</option>
                </select>
              </div>
            </div>
          </section>

          <section className="app-settings-section" aria-labelledby="backend-settings-title">
            <div className="app-settings-section-heading">
              <Wifi size={19} aria-hidden="true" />
              <div>
                <h3 id="backend-settings-title">Backend URL</h3>
                <p>Gunakan dialog backend di header untuk menguji, mengganti, atau memutus koneksi.</p>
              </div>
            </div>
            <div className="backend-preference-value">
              <span>URL aktif</span>
              <code>{currentBackendUrl || "Belum terhubung"}</code>
            </div>
            <button type="button" className="nb-button nb-button-yellow mt-3 px-3 py-2 text-sm" onClick={onConfigureBackend}>
              Buka pengaturan Backend URL
            </button>
          </section>
        </div>

        <footer className="app-settings-footer">
          <p>Perubahan disimpan otomatis di perangkat ini.</p>
          <button type="button" className="nb-button nb-button-red inline-flex items-center gap-2 px-3 py-2 text-sm" onClick={onResetAll}>
            <RotateCcw size={15} aria-hidden="true" /> Reset semua preferensi
          </button>
        </footer>
      </section>
    </div>
  );
}
