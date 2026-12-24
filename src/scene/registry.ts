import * as THREE from 'three'

// a flat thing the camera can face: centre, normal, size, right and up directions
type Face = { c: THREE.Vector3; nor: THREE.Vector3; W: number; H: number; wa: THREE.Vector3; ha: THREE.Vector3 }

// Things the desk component measures once the model is loaded,
// shared with the camera rig and the desktop overlay.
export const reg = {
  screen: null as null | Face,
  board: null as null | Face, // the guestbook clipboard
  desktopEl: null as HTMLDivElement | null, // the DOM desktop placed over the monitor screen
  desktopScale: 1,
}

export const DESKTOP_VW = 1100 // virtual width the desktop is laid out at before scaling onto the screen
