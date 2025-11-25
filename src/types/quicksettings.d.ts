declare module 'quicksettings' {
  interface QuickSettings {
    setPosition(x: number, y: number): QuickSettings;
    setWidth(width: number): QuickSettings;
    setHeight(height: number): QuickSettings;
    setDraggable(draggable: boolean): QuickSettings;
    setCollapsible(collapsible: boolean): QuickSettings;
    collapse(): QuickSettings;
    expand(): QuickSettings;
    show(): QuickSettings;
    hide(): QuickSettings;
    destroy(): void;

    addRange(title: string, min: number, max: number, value: number, step: number, callback?: (value: number) => void): QuickSettings;
    addNumber(title: string, min: number, max: number, value: number, step: number, callback?: (value: number) => void): QuickSettings;
    addBoolean(title: string, value: boolean, callback?: (value: boolean) => void): QuickSettings;
    addText(title: string, value: string, callback?: (value: string) => void): QuickSettings;
    addColor(title: string, value: string, callback?: (value: string) => void): QuickSettings;
    addDropDown(title: string, items: string[], callback?: (value: { index: number; value: string }) => void): QuickSettings;
    addButton(title: string, callback?: () => void): QuickSettings;
    addHTML(title: string, html: string): QuickSettings;

    getValue(title: string): unknown;
    setValue(title: string, value: unknown): QuickSettings;

    setGlobalChangeHandler(callback: (data: Record<string, unknown>) => void): QuickSettings;

    removeControl(title: string): QuickSettings;
    hideControl(title: string): QuickSettings;
    showControl(title: string): QuickSettings;

    saveInLocalStorage(name: string): QuickSettings;
    clearLocalStorage(name: string): QuickSettings;
  }

  interface QuickSettingsStatic {
    create(x?: number, y?: number, title?: string, parent?: HTMLElement): QuickSettings;
  }

  const QuickSettings: QuickSettingsStatic;
  export default QuickSettings;
}
