// Datos comprobados con páginas de la NASA y otras fuentes (consultadas en diciembre de 2026). dia: de mediodía a mediodía. t: temperatura media en °C.
const N = 'https://science.nasa.gov/', F = 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/';
export const HECHOS = {
  Sun: {dia: 'Una vuelta: 25 días', t: '5,500 °C en la superficie', fuentes: [['NASA', N + 'sun/facts/']], temas: [
    ['Color', 'Su luz es blanca. Desde la Tierra lo vemos amarillo porque nuestro aire esparce parte de la luz azul. Aquí va anaranjado, como en muchas imágenes de telescopio.'],
    ['Composición', 'Es casi todo hidrógeno y helio: de cada 100 átomos, unos 92 son de hidrógeno y casi 8 de helio.'],
    ['Temperatura', 'El centro está a unos 15 millones de °C; la superficie, a unos 5,500 °C. Pero la corona, su atmósfera exterior, llega a unos 2 millones de °C. Todavía se investiga por qué.'],
    ['Giro', 'No gira parejo, porque no es sólido. En el ecuador da una vuelta en unos 25 días, y cerca de los polos tarda hasta 36.']]},
  Mercury: {dia: '176 días terrestres', t: '167 °C', fuentes: [['NASA', N + 'mercury/facts/'], ['Universidad Johns Hopkins', 'https://hub.jhu.edu/2016/03/10/carbon-explains-mercury-darkness-apl-study/']], temas: [
    ['Color', 'Es gris y más oscuro que la Luna. La sonda MESSENGER halló la explicación más probable: carbono en forma de grafito, el mismo material de la punta de un lápiz.'],
    ['Atmósfera', 'Casi no tiene. Solo hay una capa finísima, llamada exosfera, con oxígeno, sodio, hidrógeno, helio y potasio.'],
    ['Interior', 'Su núcleo de metal es enorme: ocupa cerca del 85 % del radio del planeta.'],
    ['Hielo', 'Aunque está tan cerca del Sol, hay señales de hielo de agua en cráteres de los polos donde nunca entra la luz.'],
    ['¿Sabías que?', 'De un mediodía al siguiente pasan 176 días terrestres. Es el doble de lo que dura su año, de 88 días.']]},
  Venus: {dia: '117 días terrestres', t: '464 °C', fuentes: [['NASA', N + 'venus/venus-facts/'], ['Ficha de la NASA', F + 'venusfact.html']], temas: [
    ['Color', 'Vemos sus nubes, no su suelo. Son de ácido sulfúrico y reflejan muchísima luz, por eso se ve blanco cremoso. El tono amarillento aparece porque algo en ellas absorbe luz azul; qué es exactamente aún se investiga.'],
    ['Atmósfera', 'Cerca del 96 % es dióxido de carbono y un 3.5 % es nitrógeno. En el suelo, el aire aprieta unas 90 veces más que en la Tierra.'],
    ['Volcanes', 'Tiene más de mil volcanes o centros volcánicos de más de 20 km de ancho. Es posible que algunos sigan activos.'],
    ['¿Sabías que?', 'Gira al revés que la Tierra, así que el Sol sale por el oeste. Una vuelta completa le toma 243 días terrestres, más que su año, de 225.']]},
  Earth: {dia: '24 horas', t: '15 °C', fuentes: [['NASA', 'https://spaceplace.nasa.gov/blue-sky/en/'], ['NOAA', 'https://www.noaa.gov/jetstream/atmosphere']], temas: [
    ['Color', 'Se ve azul por dos razones: el aire esparce sobre todo la luz azul, y el océano absorbe más la luz roja que la azul. Lo blanco son nubes y hielo; lo verde y café, tierra firme.'],
    ['Atmósfera', 'Tiene 78 % de nitrógeno, 21 % de oxígeno y casi 1 % de argón. El dióxido de carbono es apenas el 0.04 %, pero ayuda a guardar el calor.'],
    ['Agua', 'El océano cubre cerca del 71 % de la superficie.'],
    ['¿Sabías que?', 'La gravedad de la Luna levanta las mareas de nuestros océanos, y esas mareas hacen que la Luna se aleje poco a poco.']]},
  Moon: {dia: '29.5 días terrestres', t: '−20 °C', fuentes: [['NASA', N + 'moon/facts/'], ['NASA: clima lunar', N + 'moon/weather-on-the-moon/']], temas: [
    ['Color', 'Las zonas claras son rocas antiguas, ricas en calcio y aluminio. Las manchas oscuras son lava ya fría, que tiene más hierro y titanio.'],
    ['Atmósfera', 'Es tan escasa que casi es un vacío. Tiene sobre todo helio, neón y argón.'],
    ['Temperatura', 'En el ecuador pasa de unos 120 °C de día a unos −130 °C de noche. En cráteres de los polos se han medido menos de −246 °C.'],
    ['Hielo', 'Hay hielo de agua en cráteres de los polos donde nunca da el Sol.'],
    ['¿Sabías que?', 'Se aleja de nosotros unos 3.8 cm por año, más o menos lo que crecen las uñas. Se mide con láser, gracias a espejos que dejaron las misiones Apolo.']]},
  Mars: {dia: '24 h 39 min', t: '−65 °C', fuentes: [['NASA', N + 'mars/facts/'], ['NASA: atardeceres', N + 'solar-system/planets/mars/what-does-a-sunrise-sunset-look-like-on-mars/']], temas: [
    ['Color', 'Es rojizo porque el hierro de sus rocas, suelo y polvo se oxidó, como un clavo viejo. El viento reparte ese polvo por todo el planeta.'],
    ['Atmósfera', 'Es muy delgada: menos del 1 % de la densidad de la nuestra. Cerca del 95 % es dióxido de carbono, con algo de nitrógeno y argón.'],
    ['Temperatura', 'Va de unos 20 °C a unos −153 °C. El aire es tan delgado que el calor se escapa con facilidad.'],
    ['Atardecer', 'Sus atardeceres son azules. El polvo del aire deja pasar mejor la luz azul alrededor del Sol, al revés que en la Tierra.'],
    ['¿Sabías que?', 'Su luna Fobos se acerca 1.8 metros cada cien años. En unos 50 millones de años chocará con Marte o se romperá y formará un anillo.']]},
  Ceres: {dia: 'Unas 9 horas', t: 'Muy fría: recibe poca luz del Sol', fuentes: [['NASA', N + 'dwarf-planets/ceres/facts/'], ['NASA: manchas brillantes', 'https://www.jpl.nasa.gov/news/recent-hydrothermal-activity-may-explain-ceres-brightest-area']], temas: [
    ['Color', 'Es gris y muy oscura, casi como asfalto nuevo. Los puntos blancos son sales, y reflejan cerca de la mitad de la luz que les llega. Aquí la aclaramos para que se noten sus cráteres.'],
    ['El cinturón', 'Tiene entre 1.1 y 1.9 millones de asteroides de más de 1 km. Aun así, todos juntos pesan mucho menos que nuestra Luna. Las naves lo cruzan sin peligro.'],
    ['Agua', 'Hasta una cuarta parte de Ceres, o algo más, podría ser agua, casi toda en forma de hielo bajo la superficie.'],
    ['Historia', 'Giuseppe Piazzi la descubrió en 1801. Primero la llamaron planeta, después asteroide y, desde 2006, planeta enano.']]},
  Jupiter: {dia: '9.9 horas', t: '−110 °C en lo alto de sus nubes', fuentes: [['NASA', N + 'jupiter/jupiter-facts/'], ['USGS', 'https://planetarynames.wr.usgs.gov/Page/Rings'], ['Lunas de Júpiter', 'https://en.wikipedia.org/wiki/Moons_of_Jupiter']], temas: [
    ['Color', 'Las franjas son nubes a distintas alturas. Las de arriba probablemente son de hielo de amoníaco. Nadie sabe con certeza por qué la Gran Mancha es roja; quizá la luz del Sol transforma sustancias en lo alto de la tormenta.'],
    ['Atmósfera', 'Es sobre todo hidrógeno y helio, como el Sol, con un poco de metano, amoníaco y agua.'],
    ['Interior', 'Muy adentro, la presión es tanta que el hidrógeno se vuelve líquido y conduce electricidad como un metal.'],
    ['Anillos', 'Júpiter también tiene anillos. Son muy tenues, están hechos de polvo y los descubrió la sonda Voyager 1 en 1979. Aquí se ven más brillantes de lo que son.'],
    ['Lunas', 'En abril de 2026 tenía 115 lunas confirmadas.'],
    ['¿Sabías que?', 'Si fuera una esfera hueca, cabrían unas mil Tierras adentro.']]},
  Saturn: {dia: '10.7 horas', t: '−140 °C en lo alto de sus nubes', fuentes: [['NASA', N + 'saturn/facts/'], ['USGS', 'https://planetarynames.wr.usgs.gov/Page/Rings'], ['Lunas de Saturno', 'https://en.wikipedia.org/wiki/Moons_of_Saturn']], temas: [
    ['Color', 'Lo amarillo y dorado son sus nubes de hielo de amoníaco. Encima flota una neblina que suaviza los colores, por eso sus franjas se notan menos que las de Júpiter.'],
    ['Atmósfera', 'Es casi toda hidrógeno y helio, con un poco de metano y amoníaco.'],
    ['Vientos', 'En el ecuador soplan a unos 1,800 km/h.'],
    ['Anillos', 'Son los más visibles de todo el sistema solar y están compuestos principalmente por hielo. Entre los dos más brillantes está la División de Cassini.'],
    ['Lunas', 'Tenía 293 lunas conocidas en junio de 2026, más que cualquier otro planeta.'],
    ['¿Sabías que?', 'Es menos denso que el agua, el único planeta así. Y en su polo norte los vientos forman un hexágono gigante.']]},
  Uranus: {dia: '17.2 horas', t: '−195 °C en lo alto de sus nubes', fuentes: [['NASA', N + 'uranus/facts/'], ['USGS', 'https://planetarynames.wr.usgs.gov/Page/Rings'], ['NASA: color', N + 'solar-system/why-uranus-and-neptune-are-different-colors/'], ['Ficha', F + 'uranusfact.html']], temas: [
    ['Color', 'El metano de su aire absorbe la luz roja y deja un azul verdoso. Se ve pálido porque lo cubre una capa de neblina más gruesa que la de Neptuno.'],
    ['Atmósfera', 'Es sobre todo hidrógeno y helio, con un poco de metano.'],
    ['Anillos', 'Tiene 13 anillos conocidos, muchos de ellos estrechos y oscuros. Como el planeta gira acostado, sus anillos también están casi de pie. Aquí se ven más claros y gruesos de lo que son.'],
    ['Temperatura', 'Ahí se ha medido un mínimo de −224 °C. En algunos lugares es más frío que Neptuno, aunque Neptuno está más lejos del Sol.'],
    ['¿Sabías que?', 'Se descubrió en 1781. Hasta entonces solo se conocían seis planetas, contando la Tierra.']]},
  Neptune: {dia: '16.1 horas', t: '−200 °C en lo alto de sus nubes', fuentes: [['NASA', N + 'neptune/neptune-facts/'], ['USGS', 'https://planetarynames.wr.usgs.gov/Page/Rings'], ['Oxford', 'https://www.ox.ac.uk/news/2024-01-05-new-images-reveal-what-neptune-and-uranus-really-look-0']], temas: [
    ['Color', 'Su metano absorbe la luz roja. En muchas fotos sale azul intenso porque las imágenes de la Voyager 2 se realzaron. Un estudio de 2024 mostró que en realidad se parece mucho a Urano, solo un poco más azul. Así lo ves aquí.'],
    ['Atmósfera', 'Es sobre todo hidrógeno y helio, con un poco de metano.'],
    ['Anillos', 'Tiene al menos cinco anillos principales. En el de afuera, Adams, el material se agrupa en tramos llamados arcos. Aquí se ven más brillantes, y los arcos son ilustrativos: no marcan su posición de hoy.'],
    ['Interior', 'El 80 % de su masa, o más, es un fluido caliente y denso de agua, metano y amoníaco, sobre un núcleo pequeño de roca.'],
    ['¿Sabías que?', 'Lo hallaron primero con matemáticas. En 1846, Johann Galle lo vio a solo un grado de donde Urbain Le Verrier había calculado.']]},
  Pluto: {dia: '6.4 días terrestres', t: '−232 °C', fuentes: [['NASA', N + 'dwarf-planets/pluto/facts/'], ['NASA: color de Plutón', 'https://www.nasa.gov/missions/pluto-the-other-red-planet/']], temas: [
    ['Color', 'Es rojizo y café. La luz y la radiación transforman el metano en unas sustancias oscuras llamadas tolinas, que caen al suelo como hollín. Las zonas claras son hielo.'],
    ['¿Planeta?', 'No. Para ser planeta hay que girar alrededor del Sol, ser casi redondo y haber despejado la órbita. A Plutón le falta lo último, por eso es planeta enano.'],
    ['Corazón', 'Su mancha clara en forma de corazón tiene un gran glaciar de hielo de nitrógeno que todavía fluye. La fotografió la sonda New Horizons en 2015.'],
    ['Atmósfera', 'Es muy delgada, de nitrógeno, metano y monóxido de carbono. Su neblina se ve azul.'],
    ['Cinturón de Kuiper', 'Es una dona gigante de cuerpos helados más allá de Neptuno, entre unas 30 y 55 unidades astronómicas del Sol.'],
    ['¿Sabías que?', 'New Horizons salió en enero de 2006, cuando Plutón todavía era planeta. Llegó en julio de 2015, cuando ya no lo era. La parte sur del mapa es lisa porque no se pudo fotografiar.']]}
};
