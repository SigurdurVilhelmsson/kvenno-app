/**
 * Common Icelandic first names, to notice a lab partner whose name was not typed in.
 *
 * The student types the names that are to be hidden, and those are looked for by themselves
 * (`names.ts`). This list is only for the one that was forgotten: „Ég og Gunnar vigtuðum saltið“.
 * It decides nothing. A name found by it is shown to the student, who says what is to be done.
 */

/** Names that are little else. Written with a capital anywhere, one of these is taken for a person. */
export const NAMES = `
  Agla Agnes Alexandra Amelía Andrea Andri Anna Anton Aníta Ari Arna Arnar Arndís Arnór Aron Atli
  Auður Axel Aðalheiður Aþena Baldur Baltasar Benedikt Benjamín Berglind Bergrún Bergþóra
  Birgir Birgitta Birkir Birna Bjarki Bjarney Bjarni Björgvin Bragi Brimir Bryndís Bryngeir
  Brynhildur Brynja Brynjar Bára Dagbjört Dagmar Dagný Daníel Darri Davíð Díana Dóra Eggert Egill
  Einar Eiríkur Elena Elfa Ellen Elmar Elva Elías Elín Elísa Elísabet Embla Emil Emilía Emma Erla
  Erna Eva Eyrún Eyþór Fannar Fanney Finnur Freyja Freyr Friðrik Friðrika Gabríel Gabríela Garðar
  Gréta Grétar Gunnar Gunnhildur Gunnlaugur Guðbjörg Guðjón Guðlaug Guðmundur Guðný Guðrún Gylfi
  Gísli Gústaf Hafdís Hafsteinn Hafþór Halldór Halldóra Hallgrímur Hanna Hannes Haraldur Heiða
  Heiðar Heiðdís Heiðrún Hekla Helena Helga Herdís Hermann Hildur Hilmar Hinrik Hjalti Hlíðar
  Hrafnhildur Hrafnkell Hrefna Huginn Hugrún Hulda Hákon Hörður Inga Ingi Ingibjörg Ingunn Ingvar
  Ingólfur Iðunn Jakob Jasmín Jenný Jens Jóhann Jóhanna Jóhannes Jóna Jónas Jónína Jökla Jörundur
  Júlía Júlíus Karen Karítas Karólína Katla Katrín Kjartan Klara Kolbrún Konráð Kristbjörg
  Kristinn Kristjana Kristján Kristín Kristófer Laufey Leifur Leó Lilja Linda Lovísa Lára Magnea
  Magnús Maren Margrét Marta María Marín Matthildur Matthías Mikael Nanna Natalía Njáll Nína Nói
  Oddný Oddur Orri Páll Pálína Pétur Ragna Ragnar Ragnheiður Rakel Rebekka Ronja Rut Rósa Rúna
  Rúnar Salka Sandra Sara Selma Sesselja Sigmundur Sigríður Sigrún Sigurbjörg Sigurjón Sigurlaug
  Sigurður Silja Sindri Skarphéðinn Skúli Snorri Snædís Soffía Stefanía Stefnir Stefán Steinar
  Steingrímur Steinunn Stella Styrmir Sunna Sunneva Svanhildur Svava Sveinn Sverrir Sæunn Sævar
  Sólrún Sólveig Sölvi Tanja Tara Teitur Telma Thelma Theódór Tinna Torfi Trausti Tryggvi Tómas
  Týr Unnur Vala Valdimar Valgeir Valgerður Vigdís Viktor Viktoría Vilborg Vilhelm Vilhjálmur
  Vésteinn Ylfa Zophonías Ágúst Ágústa Árni Áróra Ása Ásdís Ásgeir Áskell Áslaug Ásrún Ásta Ástrós
  Ástþór Ægir Íris Ísabella Ísak Ísold Ívar Ólafur Ólafía Ólöf Ómar Óskar Óðinn Ögmundur Össur
  Úlfar Ýmir Þorbjörg Þorgeir Þorkell Þorsteinn Þorvaldur Þráinn Þór Þóra Þórarinn Þórdís
  Þórhildur Þórir Þórunn Þórður
`
  .trim()
  .split(/\s+/);

/**
 * Names that are also words a report could begin a sentence or a table cell with (Birta, Saga,
 * Logi, Jón), or parts of a scientist's name. These count only inside a sentence, where nothing but
 * a name has a capital.
 */
export const NAMES_AND_WORDS = `
  Alda Bergur Birta Björg Björk Björn Bogi Dagur Dröfn Dögg Eik Erlendur Fjóla Flóki Halla Harpa Helgi
  Hjörtur Hlynur Hlíf Hrafn Hreinn Hrönn Jón Jökull Karl Ketill Kári Lind Logi Máni Már Nökkvi
  Reynir Rós Saga Snær Steinn Svala Svanur Sól Sóley Tindur Una Valur Vera Víkingur Víðir Ósk Örn
  Ösp Úlfur Ýr
`
  .trim()
  .split(/\s+/);
