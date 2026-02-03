import QuickSettings from 'quicksettings';

const SETTINGS_KEY_PREFIX = 'sketch-settings-';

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
      window.location.reload();
    })
    .addButton('Delete', async () => {
      if (!selectedName) return;
      try {
        await fetch(
          `/api/presets?sketchId=${encodeURIComponent(sketchId)}&name=${encodeURIComponent(selectedName)}`,
          { method: 'DELETE' },
        );
        delete presets[selectedName];
        selectedName = '';
        refreshDropdown();
      } catch (e) {
        console.warn('Failed to delete preset:', e);
      }
    })
    .addText('Name', '', () => {})
    .addButton('Save Current', async () => {
      const name = (panel.getValue('Name') as string || '').trim();
      if (!name) return;
      const snapshot = JSON.parse(JSON.stringify(settings));
      try {
        await fetch('/api/presets', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ sketchId, name, settings: snapshot }),
        });
        presets[name] = snapshot;
        refreshDropdown();
        panel.setValue('Name', '');
      } catch (e) {
        console.warn('Failed to save preset:', e);
      }
    })
    .setCollapsible(true)
    .collapse();

  // Grab reference to the select element inside the presets panel DOM
  const allPanels = container.querySelectorAll('.qs_main');
  const panelDom = allPanels[allPanels.length - 1] as HTMLElement;
  const selectEl = panelDom.querySelector('select') as HTMLSelectElement | null;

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
    .then((res) => res.json())
    .then((data) => {
      presets = data.presets || {};
      refreshDropdown();
    })
    .catch((e) => console.warn('Failed to fetch presets:', e));
};
