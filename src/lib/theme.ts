const SCHLUESSEL = 'theme'

export function istDunkel(): boolean {
  return document.documentElement.classList.contains('dark')
}

export function setzeTheme(dunkel: boolean): void {
  document.documentElement.classList.toggle('dark', dunkel)
  localStorage.setItem(SCHLUESSEL, dunkel ? 'dunkel' : 'hell')
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dunkel ? '#111315' : '#eeebe4')
}
