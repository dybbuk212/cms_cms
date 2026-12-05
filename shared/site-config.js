// Source unique des informations du cabinet pour le SEO (JSON-LD, pages, sitemap).
// Tout champ vide est ignoré : rien n'est publié tant qu'il n'est pas renseigné.
export const site = {
  name: { fr: 'Dr Yassir Chaibi', ar: 'الدكتور ياسر الشعيبي' },
  clinicName: { fr: 'Cabinet du Dr Yassir Chaibi', ar: 'عيادة الدكتور ياسر الشعيبي' },
  tagline: { fr: 'Dermatologie & esthétique · Tanger', ar: 'طب الجلد والتجميل · طنجة' },
  phone: '+212539320407', phoneDisplay: '05 39 32 04 07',
  whatsapp: '+212639320407', // distinct du fixe : à indiquer comme tel partout
  address: { street: '39, avenue Prince Moulay Abdellah', city: 'Tanger', postalCode: '90000', country: 'MA' },
  geo: null, // repris du guide ; à vérifier sur Google Maps
  mapUrl: 'https://maps.app.goo.gl/NuFWofurxiVVA5K78',
  // URL réelles uniquement : fiche Google, Facebook, Instagram, annuaires (DabaDoc, med.ma...)
  sameAs: [],
  areaServed: ['Tanger'], // communes réellement desservies ; retirer ce qui ne l'est pas
  doctor: {
    jobTitle: { fr: 'Dermatologue', ar: 'طبيب الأمراض الجلدية' },
    // À fournir par le docteur ; ne rien inventer. Exemple : ['Faculté de médecine de Rabat']
    alumniOf: [],
    languages: ['fr', 'ar']
  },
  hours: [
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '09:00', closes: '12:00' },
    { days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], opens: '13:00', closes: '17:00' },
    { days: ['Saturday'], opens: '10:00', closes: '13:30' }
  ],
  servicePagesApproved: false, // Mettre à true seulement après validation médecin + relecture arabe des 10 textes.
  homeUpdated: undefined // lastmod de l'accueil : à modifier quand le contenu change réellement
};
