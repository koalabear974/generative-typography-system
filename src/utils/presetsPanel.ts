import QuickSettings from 'quicksettings';

const SETTINGS_KEY_PREFIX = 'sketch-settings-';

/* ---- Lightweight toast notification ---- */
let toastStyleInjected = false;

function showToast(message: string, type: 'success' | 'error' = 'success') {
  if (!toastStyleInjected) {
    const style = document.createElement('style');
    style.textContent = `
      .preset-toast {
        position: fixed;
        bottom: 24px;
        left: 50%;
        transform: translateX(-50%) translateY(20px);
        padding: 10px 20px;
        border-radius: 6px;
        color: #fff;
        font-family: 'IBM Plex Mono', monospace;
        font-size: 13px;
        z-index: 10000;
        opacity: 0;
        transition: opacity 0.25s, transform 0.25s;
        pointer-events: none;
      }
      .preset-toast.visible {
        opacity: 1;
        transform: translateX(-50%) translateY(0);
      }
      .preset-toast.success { background: #2e7d32; }
      .preset-toast.error   { background: #c62828; }
    `;
    document.head.appendChild(style);
    toastStyleInjected = true;
  }

  const el = document.createElement('div');
  el.className = `preset-toast ${type}`;
  el.textContent = message;
  document.body.appendChild(el);

  // Trigger animation
  requestAnimationFrame(() => el.classList.add('visible'));

  setTimeout(() => {
    el.classList.remove('visible');
    setTimeout(() => el.remove(), 300);
  }, 2500);
}

/**
 * Add a "Presets" QuickSettings panel to a sketch.
 * - Save current params under a name (stored in Vercel KV via API)
 * - Load a previously saved preset (writes to localStorage and reloads)
 * - Delete the currently selected preset
 */
export const setupPresetsPanel = (
  container: HTMLElement,
  sketchId: string,
  settings: Record<string, unknown>,
  x: number = 0,
  y: number = 0,
  onExportHTML?: () => string,
): void => {
  let presets: Record<string, Record<string, unknown>> = {};
  let selectedName = '';

  const panel = QuickSettings.create(x, y, 'Presets', container)
    .addDropDown('Preset', ['(none)'], (v: { index: number; value: string }) => {
      selectedName = v.index === 0 ? '' : v.value;
    })
    .addButton('Load', () => {
      if (!selectedName || !presets[selectedName]) return;
      localStorage.setItem(
        SETTINGS_KEY_PREFIX + sketchId,
        JSON.stringify(presets[selectedName]),
      );
      showToast(`Loaded "${selectedName}"`);
      setTimeout(() => window.location.reload(), 600);
    })
    .addButton('Delete', async () => {
      if (!selectedName) return;
      const deletedName = selectedName;
      try {
        const res = await fetch(
          `/api/presets?sketchId=${encodeURIComponent(sketchId)}&name=${encodeURIComponent(selectedName)}`,
          { method: 'DELETE' },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        delete presets[selectedName];
        selectedName = '';
        refreshDropdown();
        showToast(`Deleted "${deletedName}"`);
      } catch (e) {
        console.warn('Failed to delete preset:', e);
        showToast(`Failed to delete "${deletedName}"`, 'error');
      }
    })
    .addText('Name', '', () => {})
    .addButton('Save Current', async () => {
      const name = (panel.getValue('Name') as string || '').trim();
      if (!name) return;
      const snapshot = JSON.parse(JSON.stringify(settings));
      try {
        const res = await fetch('/api/presets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sketchId, name, settings: snapshot }),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        presets[name] = snapshot;
        refreshDropdown();
        panel.setValue('Name', '');
        showToast(`Saved "${name}"`);
      } catch (e) {
        console.warn('Failed to save preset:', e);
        showToast(`Failed to save "${name}"`, 'error');
      }
    });

  if (onExportHTML) {
    panel.addButton('Export HTML', () => {
      const html = onExportHTML();
      const blob = new Blob([html], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${sketchId}.html`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('HTML exported!');
    });
  }

  panel.setCollapsible(true).collapse();

  // Access the select element directly from QuickSettings internals
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const selectEl = (panel as any)._controls?.['Preset']?.control as HTMLSelectElement | null;

  const refreshDropdown = () => {
    if (!selectEl) return;
    const names = ['(none)', ...Object.keys(presets)];
    selectEl.innerHTML = '';
    for (const n of names) {
      const opt = document.createElement('option');
      opt.value = n;
      opt.textContent = n;
      selectEl.appendChild(opt);
    }
    selectedName = '';
  };

  // Fetch existing presets from API
  fetch(`/api/presets?sketchId=${encodeURIComponent(sketchId)}`)
    .then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json();
    })
    .then((data) => {
      presets = data.presets || {};
      refreshDropdown();
    })
    .catch((e) => {
      console.warn('Failed to fetch presets:', e);
      showToast('Failed to load presets', 'error');
    });
};
