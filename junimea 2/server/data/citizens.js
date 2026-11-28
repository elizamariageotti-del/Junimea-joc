// "educated" decide mecanica de text clar/blurat din Etapa 3.
// Reprezintă accesul la educație în secolul al XIX-lea, nu inteligența.
module.exports = {
  names: [
    'Gheorghe Tudose', 'Ilinca Moraru', 'Costache Barbu', 'Safta Lupu', 'Vasile Chirilă',
    'Anița Dobre', 'Toma Ursu', 'Smaranda Pavel', 'Neculai Hrib', 'Profira Ionescu',
    'Dumitru Arhip', 'Zamfira Roman', 'Ștefan Mihalache', 'Catinca Albu', 'Leon Vasilescu',
    'Elisabeta Pop', 'Radu Mavrodin', 'Aglaia Stoica', 'Manole Cojocaru', 'Sultana Bejan',
    'Petrache Iorga', 'Marghioala Ene', 'Alecu Roșca', 'Tinca Gavrilă', 'Iordache Matei',
    'Veta Rusu', 'Grigore Anghel', 'Domnica Sava',
  ],
  commons: [
    { occ: 'Țăran', edu: 'Fără școală', educated: false },
    { occ: 'Muncitor', edu: 'Fără școală', educated: false },
    { occ: 'Servitor', edu: 'Fără școală', educated: false },
    { occ: 'Meșteșugar', edu: 'Școală elementară', educated: true },
    { occ: 'Negustor sărac', edu: 'Școală elementară', educated: true },
  ],
  wealthy: [
    { occ: 'Boier', edu: 'Studii în străinătate', educated: true },
    { occ: 'Burghez', edu: 'Studii medii', educated: true },
    { occ: 'Profesor', edu: 'Studii superioare', educated: true },
    { occ: 'Negustor bogat', edu: 'Studii medii', educated: true },
    { occ: 'Funcționar', edu: 'Studii medii', educated: true },
  ],
};
