// Regulile programărilor. Orele în care lucrează Ioana NU mai sunt aici: le schimbă ea din aplicație
// („Orele mele”) și stau în baza de date, în tabelul `program`.

export const PROGRAMARI = {
  fusOrar: "Europe/Bucharest",
  // Include pregătirea și curățenia
  durataSlotMinute: 180,
  // Semipermanentul e mai scurt: un slot de 3h se împarte în două intervale de 1h30.
  // E și cel mai scurt slot care are sens în program
  durataSemipermanentMinute: 90,
  preavizMinimOre: 12,
  // Câte zile calendaristice în avans se poate rezerva, socotite de azi (ultima zi e inclusă întreagă)
  maxZileAvans: 90,

  // Cererile cu poze țin ora ocupată până le confirmă Ioana: cel mult atâtea ore de la trimitere...
  expirareCerereOre: 24,
  // ...dar nu mai târziu de atâtea ore înainte de programare
  expirareInainteOre: 3,
  // Protecție la rezervări false: programări viitoare active pe același număr de telefon
  maxActivePeTelefon: 2,
  // și cereri de pe site într-o oră, de la toată lumea la un loc
  maxCereriPeOra: 12,
  // Datele clientelor se șterg singure la atâtea luni după programare
  pastrareLuni: 12,

  // Cu cât timp înainte de programare primește Ioana mementoul
  mementoMinute: 30,
  // Când primește, seara, programările de a doua zi (Vercel gratuit poate întârzia până la 15 minute)
  rezumatOra: 19,
  // Cozile Vercel prin care trec; schimbarea numelor pierde mesajele deja puse
  coadaMementouri: "mementouri",
  coadaZilnica: "rulare-zilnica",
};
