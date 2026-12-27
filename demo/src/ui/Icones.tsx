const D: Record<string, string> = {
  loupe: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm5 12 5 5',
  compte: 'M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM4 21c0-4.5 3.5-7 8-7s8 2.500 8 7',
  panier: 'M3 4h3l2.500 11h10L21 7H7M9.500 20h.01M17.500 20h.01',
  fermer: 'M5 5l14 14M19 5 5 19', gauche: 'M15 5l-7 7 7 7', droite: 'M9 5l7 7-7 7', bas: 'M5 9l7 7 7-7',
  pause: 'M8 5v14M16 5v14', lecture: 'M7 4l13 8-13 8Z', oeil: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12Zm10-3a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  tel: 'M5 3h4l2 5-2.500 2a12 12 0 0 0 5.500 5.500l2-2.500 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 5a2 2 0 0 1 2-2Z', mail: 'M3 6h18v13H3ZM3 7l9 7 9-7',
  telecharger: 'M12 3v12M7 11l5 5 5-5M4 20h16', doc: 'M6 3h9l4 4v14H6ZM14 3v5h5M9 13h7M9 17h7',
  pelle: 'M3 20h11M4 17h9v-4H9V9H5v8M9 11l5-6 6 5M20 10l1 5h-5l1-4', pioche: 'M4 8c5-5 11-5 16 0M12 5v16M12 5v3M3 21h18',
  tracteur: 'M7 13a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM18 16a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5ZM6 12V4h7l1 7h6v5M11 18h4', ancre: 'M12 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM12 7v14M8 11h8M4 14c0 4 4 7 8 7s8-3 8-7',
  camion: 'M2 6h12v11H2ZM14 10h4l4 4v3h-8M6 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM17 17a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z', cle: 'M20 6a5 5 0 0 1-7 6l-7 8-3-3 8-7a5 5 0 0 1 6-7l-3 3 3 3Z',
  moteur: 'M4 10h3V7h8v3h3l2 3v5h-4l-2 2H7v-4H4ZM9 4h4M11 4v3M2 11v5', engrenage: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  verin: 'M2 9h11v6H2ZM13 12h7M20 8v8M5 9V6M10 9V6', goutte: 'M12 3s7 7.500 7 12a7 7 0 0 1-14 0c0-4.500 7-12 7-12ZM9 15a3 3 0 0 0 3 3',
  air: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7', thermo: 'M10 4a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0ZM12 9v8',
  boite: 'M3 7l9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4M12 11v10', stock: 'M3 21V8l9-5 9 5v13M7 21v-8h10v8M7 17h10', casque: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h3v5H4ZM17 14h3v5h-3ZM20 19c0 2-3 3-6 3',
  bouclier: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6ZM8 12l3 3 5-6',
}
export default function Icone({ n, t = 22 }: { n: string; t?: number }) {
  return <svg className="icone" width={t} height={t} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="square" aria-hidden="true"><path d={D[n]} /></svg>
}
