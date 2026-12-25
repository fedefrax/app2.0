// Guida dell'app, usata dall'assistente: il client la mostra per le domande frequenti (senza AI),
// il server la passa all'AI per le domande libere. Se cambia una schermata, aggiorna qui.

export interface GuideTopic {
  id: string;
  q: string; // domanda suggerita
  a: string; // risposta
  acts: string[]; // pulsanti proposti, vedi ASSIST_ACTS
  kw: string; // parole per la ricerca senza AI
  on: string[]; // schermate in cui suggerirla
  only?: "weather" | "noweather" | "account"; // solo se il servizio è attivo (o spento)
}

/** Pulsanti che l'assistente può proporre: chiave -> testo. Le azioni sono in app.js (ASGO). */
export const ASSIST_ACTS: Record<string, string> = {
  oggi: "Vai a Oggi", armadio: "Vai ad Armadio", outfit: "Vai a Outfit", obiettivi: "Vai a Obiettivi", profilo: "Vai al profilo",
  agenda: "Apri l'agenda", stats: "Apri le statistiche", wishlist: "Apri la wishlist", pezzo: "Apri Il pezzo giusto", valigia: "Apri la valigia", taglie: "Apri le taglie",
  armocromia: "Apri l'armocromia", consulente: "Apri il consulente", personalizza: "Personalizza l'app",
  nuovoCapo: "Aggiungi un capo", creaOutfit: "Crea un outfit", dressMe: "Prova Dress me", stylist: "Apri lo Stylist AI",
  nuovoObiettivo: "Nuovo obiettivo", meteo: "Imposta il meteo", nuovaCategoria: "Nuova categoria", gusti: "Aggiorna i tuoi gusti", trucchi: "Apri i trucchi", nuovoTrucco: "Aggiungi un trucco", piuInsieme: "Carica più capi insieme", settimanaAI: "Pianifica la settimana con l'AI",
};

export const GUIDE: GuideTopic[] = [
  { id: "inizio", q: "Da dove comincio?", on: ["oggi", "profilo"], kw: "iniziare cominciare inizio primi passi funziona nuovo",
    a: "Parti dai capi che usi di più: in Armadio tocca «Carica tanti capi in una volta» e scegli fino a 15 foto, lo sfondo si toglie da solo. Con 20 capi gli outfit diventano molto più vari. Poi segna ogni giorno cosa indossi: in Oggi trovi i Primi passi, che ti guidano uno alla volta e danno 10 punti ciascuno.", acts: ["piuInsieme", "nuovoCapo"] },
  { id: "capo", q: "Come aggiungo un capo?", on: ["armadio", "oggi"], kw: "aggiungere capo foto caricare vestito inserire nuovo",
    a: "In Armadio tocca Aggiungi e scegli una foto: tocca Scontorna per togliere lo sfondo e, se l'AI è attiva, compila nome, tipo, colore e stagione, tu controlli. Se hai tanti capi, usa «Carica tanti capi in una volta». Aggiungi anche il prezzo: serve per calcolare il costo per uso.", acts: ["nuovoCapo", "piuInsieme"] },
  { id: "video", q: "Posso caricare più capi insieme?", on: ["armadio", "trucchi"], kw: "video insieme tanti molti multipli contemporaneamente caricare veloce foto galleria quindici",
    a: "Sì: in Armadio tocca «Carica tanti capi in una volta» (o, in Nuovo capo, «Ne hai tanti? Caricali insieme») e scegli fino a 15 foto dalla galleria. Tolgo lo sfondo a ogni foto sul tuo telefono e indovino il colore; se l'AI è attiva riconosce anche il tipo. Tu controlli l'elenco e li aggiungi tutti con un tocco. Puoi usare anche un video di massimo 2 minuti: 5 al mese gratis, 20 con il Premium.", acts: ["piuInsieme"] },
  { id: "sfondo", q: "Come tolgo lo sfondo da una foto?", on: ["armadio"], kw: "sfondo scontornare ritagliare foto rimuovi",
    a: "Quando aggiungi o modifichi un capo, tocca Scontorna sotto la foto: lo sfondo si toglie da solo, sul tuo telefono. Se il bordo non ti convince, tocca Ritocca e contorna il capo con il dito.", acts: ["armadio"] },
  { id: "indossato", q: "Come segno cosa ho indossato?", on: ["oggi", "agenda", "stats", "armadio"], kw: "segnare indossato messo oggi usare usato indosso",
    a: "Se hai un outfit pianificato, in Oggi tocca «L'ho indossato». Per un solo capo, aprilo in Armadio e tocca «L'ho messo oggi». Ogni giorno segnato vale 2 punti e tiene aggiornate statistiche e obiettivi.", acts: ["oggi", "armadio"] },
  { id: "outfit", q: "Come creo un outfit?", on: ["outfit", "oggi"], kw: "creare outfit comporre abbinamento look combinazione",
    a: "Hai tre modi. Crea: scorri i capi riga per riga e scegli tu. Dress me: un abbinamento automatico in base a occasione, stile e meteo. Stylist AI: descrivi cosa ti serve e l'AI propone un look con i tuoi capi.", acts: ["creaOutfit", "dressMe", "stylist"] },
  { id: "gusti", q: "Come ricevo outfit più adatti a me?", on: ["outfit", "profilo"], kw: "gusti preferenze consigli adatti domande risposte piacciono proposte stile colori evitare",
    a: "Rispondi alle domande sui tuoi gusti, in Tu: giornate, stile, cosa conta per te, colori che ami o eviti e cosa non indossi mai. Dress me e lo Stylist AI usano le risposte per ogni proposta, e puoi cambiarle quando vuoi.", acts: ["gusti"] },
  { id: "trucchi", q: "Come uso i trucchi nell'app?", on: ["trucchi", "armadio"], kw: "trucco trucchi makeup rossetto mascara beauty smalto ombretto cosmetici",
    a: "In Trucchi aggiungi i prodotti che hai, con tonalità e finitura. Da quel momento sotto gli outfit trovi un abbinamento trucco con i tuoi prodotti, e con Cambia ne vedi un altro, o con Scegli decidi tu. Vale anche in Crea outfit, in agenda e in valigia. I trucchi non contano negli obiettivi e nelle statistiche dei vestiti.", acts: ["nuovoTrucco", "trucchi"] },
  { id: "pao", q: "Come so se un trucco è da sostituire?", on: ["trucchi"], kw: "scadenza scaduto scade aperto apertura mesi sostituire",
    a: "Sulla confezione cerca il simbolo del barattolo aperto con un numero, per esempio 12M: sono i mesi consigliati dopo l'apertura. Inserisci quel numero e la data in cui l'hai aperto, e l'app ti avvisa un mese prima.", acts: ["trucchi"] },
  { id: "lookbook", q: "A cosa servono i lookbook?", on: ["outfit"], kw: "lookbook cartella raccolta organizzare outfit",
    a: "Sono cartelle per i tuoi outfit, per esempio Lavoro o Weekend. Scrivi il nome del lookbook quando salvi un outfit: poi in Outfit li filtri con un tocco.", acts: ["outfit"] },
  { id: "agenda", q: "Come pianifico la settimana?", on: ["agenda", "oggi", "outfit"], kw: "pianificare agenda settimana calendario giorno evento programmare",
    a: "In Agenda tocca un giorno e scegli un outfit salvato, oppure creane uno per quel giorno. Puoi aggiungere più outfit nello stesso giorno, con nome e orario, e una nota per l'evento. Con il Premium tocca «Pianifica la settimana con l'AI»: prepara un outfit per ogni giorno libero, con il meteo e i tuoi impegni.", acts: ["agenda", "settimanaAI"] },
  { id: "pronto", q: "Come mi preparo per un evento?", on: ["agenda", "oggi"], kw: "evento matrimonio festa prepararsi pronto preparare orario uscita promemoria occasione ricordami",
    a: "In Agenda tocca il giorno, scegli il look e scrivi il nome dell'evento. Nei 7 giorni prima, in Oggi trovi cosa sistemare: capi da lavare, trucchi da sostituire, scarpe mancanti. Con l'ora di uscita calcola anche quando iniziare, e puoi salvare i promemoria nel calendario.", acts: ["agenda"] },
  { id: "meteoAuto", only: "weather", q: "Come imposto il meteo?", on: ["oggi"], kw: "meteo citta temperatura pioggia tempo clima",
    a: "In Oggi tocca l'etichetta del meteo accanto alla data e cerca la tua città: da lì si aggiorna da solo. Puoi anche inserire temperatura e tempo a mano. Dress me, lo Stylist e la settimana con l'AI ne tengono conto.", acts: ["meteo"] },
  { id: "meteoMano", only: "noweather", q: "Come imposto il meteo?", on: ["oggi"], kw: "meteo citta temperatura pioggia tempo clima",
    a: "In Oggi tocca l'etichetta del meteo accanto alla data e inserisci città, temperatura e tempo. Qui non si aggiorna da solo, quindi cambialo quando serve: Dress me e lo Stylist ne tengono conto.", acts: ["meteo"] },
  { id: "temperature", q: "Come evito proposte fuori stagione?", on: ["outfit", "armadio"], kw: "stagione caldo freddo temperatura propone sbagliato inverno estate",
    a: "Apri il capo, tocca Modifica e indica le stagioni e le temperature adatte (Da e A). Fuori da quelle temperature Dress me e lo Stylist non lo propongono.", acts: ["armadio"] },
  { id: "trovare", q: "Come ritrovo un capo?", on: ["armadio"], kw: "cercare trovare filtro filtri ordinare ricerca etichette",
    a: "In Armadio cerca per nome, marca o colore. Con Filtri scegli stagione, etichette, bucato e note; accanto puoi ordinare, per esempio per meno indossati o costo per uso più basso.", acts: ["armadio"] },
  { id: "categorie", q: "Posso creare categorie mie?", on: ["armadio"], kw: "categoria categorie etichette tag organizzare gruppi palestra",
    a: "Sì: in Armadio tocca Nuova categoria, per esempio Palestra o Montagna. Un capo può stare in più categorie. Per dettagli più piccoli usa le etichette, da Modifica nella scheda del capo.", acts: ["nuovaCategoria"] },
  { id: "bucato", q: "Come gestisco il bucato?", on: ["armadio"], kw: "bucato lavare sporco lavato pulito lavatrice",
    a: "Nella scheda del capo tocca «Da lavare», oppure in Modifica indica ogni quanti utilizzi va lavato: l'app lo segnala da sola. In Armadio compare l'elenco dei capi da lavare, con «Tutto lavato» quando hai finito.", acts: ["armadio"] },
  { id: "cpw", q: "Cos'è il costo per uso?", on: ["stats", "armadio"], kw: "costo per uso utilizzo prezzo valore conviene soldi",
    a: "È il prezzo del capo diviso per le volte che l'hai indossato: più è basso, più quel capo ti ha ripagato. Funziona se inserisci i prezzi e segni quando indossi i capi. Lo trovi nelle Statistiche e nella scheda di ogni capo.", acts: ["stats"] },
  { id: "prezzi", q: "Come nascondo i prezzi?", on: ["stats"], kw: "nascondere prezzi valore occhio privacy",
    a: "Tocca l'icona dell'occhio accanto a «Il tuo guardaroba» in Armadio, o accanto a Valore nelle Statistiche. Con un altro tocco i prezzi tornano visibili.", acts: ["armadio"] },
  { id: "obiettivi", q: "Come funzionano gli obiettivi?", on: ["obiettivi"], kw: "obiettivo obiettivi sfida traguardo raggiungere",
    a: "Gli obiettivi partono da soli quando hai almeno 3 capi (rimettere in circolo i capi dimenticati, pianificare la settimana, creare outfit, indossare più capi). Puoi spegnerli con l'interruttore «Obiettivi automatici» o aggiungerne uno dall'elenco in fondo alla pagina. Il progresso si aggiorna da solo; quando ne completi uno, in alto compare il regalo da toccare per riscattare i punti.", acts: ["obiettivi"] },
  { id: "punti", q: "Come salgo di livello?", on: ["obiettivi", "profilo"], kw: "punti livello livelli salire medaglie premi musa premio serie giorni fila costanza",
    a: "Un obiettivo raggiunto vale 100 punti (60 se è libero), una settimana pianificata 30 se hai quell'obiettivo attivo, un giorno segnato 2. Se segni cosa indossi per tanti giorni di fila ricevi punti extra: +20 a 7 giorni, +75 a 30, +200 a 100, e la medaglia Costanza (un giorno saltato a settimana non interrompe la serie). Contano al massimo 4 obiettivi ogni 30 giorni. I livelli partono da 150, 400, 800 e 1500 punti.", acts: ["obiettivi"] },
  { id: "verifica", q: "Perché un obiettivo non dà subito i punti?", on: ["obiettivi"], kw: "punti non arrivano verifica obiettivo raggiunto perche attesa",
    a: "Un obiettivo conta solo dopo almeno 24 ore dall'inizio, e quello sul costo per utilizzo dopo 7 giorni. «Indossato» vale se lo segni al massimo 2 giorni dopo. Se hai già 4 obiettivi premiati negli ultimi 30 giorni, i punti arrivano più avanti.", acts: ["obiettivi"] },
  { id: "vendi", q: "Come vendo un capo che non uso?", on: ["armadio", "stats"], kw: "vendere vendi vendo ebay vinted usato annuncio seconda vita incassato soldi venduto",
    a: "Apri il capo e tocca Vendilo: l'app prepara titolo, descrizione e un prezzo indicativo da copiare su eBay. L'annuncio lo pubblichi tu. Segnalo in vendita e Dress me non lo propone più; quando lo vendi, l'incasso resta nelle Statistiche.", acts: ["armadio", "stats"] },
  { id: "dimenticati", q: "Cosa faccio con i capi dimenticati?", on: ["stats", "obiettivi"], kw: "dimenticati non uso mai fermi donare riposano",
    a: "In Armadio ordina per «Indossati da più tempo», apri un capo e tocca Abbinalo: ti propone un look che lo contiene. Puoi anche iniziare l'obiettivo «Rimetti in circolo i dimenticati» oppure toccare Vendilo.", acts: ["armadio", "nuovoObiettivo"] },
  { id: "pezzo", q: "Cosa mi manca nell'armadio?", on: ["pezzo", "wishlist"], kw: "manca mancano comprare idee consigli acquisto pezzo giusto nuovo completare ebay",
    a: "Tocca Idee nella barra in basso e trovi Il pezzo giusto: propone pochi capi che si abbinano a quelli che hai, in base ai tuoi gusti. Il cuore li salva in wishlist e da lì puoi cercarli su eBay. Se un'idea non ti piace, tocca Non fa per me.", acts: ["pezzo", "wishlist"] },
  { id: "wishlist", q: "A cosa serve la wishlist?", on: ["wishlist"], kw: "wishlist desideri comprare acquisto acquisti",
    a: "Salva lì quello che ti piace prima di comprarlo: ti dice con quanti tuoi capi si abbina e se hai già qualcosa di simile. Tocca un desiderio per aggiungere una foto, anche uno screenshot, e il link del negozio. Puoi salvarci anche i trucchi. Quando lo compri, tocca Comprato: passa nell'armadio o nel beauty case.", acts: ["wishlist"] },
  { id: "valigia", q: "Come preparo la valigia?", on: ["valigia"], kw: "valigia viaggio partire vacanza lista bagaglio",
    a: "Tocca Nuovo viaggio e indica meta, date e clima: l'app prepara la lista dai tuoi capi più usati. Se usi i trucchi, ti propone anche il beauty case. Spunta quello che hai messo in valigia e aggiungi altri essenziali. Se poi aggiungi capi all'armadio, usa «Rigenera lista capi».", acts: ["valigia"] },
  { id: "armocromia", q: "Cos'è l'armocromia?", on: ["armocromia"], kw: "armocromia colori stagione selfie palette valorizzano",
    a: "Indica quali colori ti valorizzano vicino al viso. La scopri con un selfie analizzato dall'AI (la foto non viene salvata) o scegliendo la stagione se la conosci già. Poi l'app ne tiene conto negli abbinamenti.", acts: ["armocromia"] },
  { id: "consulente", q: "Cosa fa il consulente stile?", on: ["consulente"], kw: "consulente parere foto stile consiglio",
    a: "Carichi una tua foto a figura intera, con luce naturale, e l'AI ti dà un parere su colori, forme e capi del tuo armadio su cui puntare. Puoi aggiungere una domanda precisa.", acts: ["consulente"] },
  { id: "aspetto", q: "Come cambio l'aspetto dell'app?", on: ["personalizza", "profilo"], kw: "tema scuro chiaro icone testo grande aspetto colore personalizzare lingua inglese english",
    a: "In Tu apri Personalizza profilo: trovi foto o avatar, nome, tema dell'app, chiaro o scuro, stile delle icone, frase del giorno, lingua (italiano o inglese), dimensione del testo e animazioni.", acts: ["personalizza"] },
  { id: "nomeBot", q: "Posso cambiarti nome?", on: ["personalizza"], kw: "cambiarti chiamarti chiamarlo rinominare assistente nome cambiare",
    a: "Certo: tocca la matita accanto al mio nome, qui in alto, e scrivi quello che preferisci. Lo trovi anche in Tu, Personalizza profilo.", acts: ["personalizza"] },
  { id: "dati", q: "Posso scaricare o cancellare i miei dati?", on: ["profilo"], kw: "dati scaricare esportare cancellare svuotare privacy eliminare",
    a: "Sì, in Tu, sotto Account e dati: «Scarica i miei dati» salva una copia, «Svuota l'armadio» cancella capi, outfit, agenda, viaggi e obiettivi. Svuotare non si può annullare: scarica prima una copia.", acts: ["profilo"] },
  { id: "account", only: "account", q: "Come elimino il mio account?", on: [], kw: "account eliminare cancellare uscire password",
    a: "In Tu, sotto Account e dati, trovi Esci ed Elimina account. L'eliminazione chiede la password e cancella per sempre tutti i tuoi dati.", acts: ["profilo"] },
  { id: "settimanaAI", q: "Cos'è la settimana con l'AI?", on: ["agenda", "oggi"], kw: "settimana pianificata intelligenza artificiale sette outfit automatico domenica",
    a: "È una funzione Premium: in Oggi o in Agenda tocca «Pianifica la settimana con l'AI», scegli i giorni e l'occasione di ognuno. L'AI prepara outfit diversi tra loro con i tuoi capi, il meteo previsto e i tuoi impegni. Tu tieni quelli che ti piacciono e li salvi nell'agenda; i giorni già pianificati non vengono toccati.", acts: ["settimanaAI", "agenda"] },
  { id: "stylistLimiti", q: "Quante volte posso usare lo Stylist AI?", on: ["outfit", "oggi"], kw: "stylist limite quante volte creazioni mese gratis bonus",
    a: "Senza Premium lo Stylist AI crea 5 outfit al mese, più uno in regalo per ogni obiettivo raggiunto (al massimo 4 al mese). Con il Premium arrivi fino a 30 al giorno. Dress me invece è sempre gratis e senza limiti.", acts: ["stylist", "obiettivi"] },
  { id: "strumenti", q: "Dove trovo valigia, wishlist e statistiche?", on: ["oggi", "profilo"], kw: "strumenti valigia wishlist statistiche taglie agenda consulente dove trovo",
    a: "In Oggi, in fondo, c'è la fila Strumenti: Armocromia, Statistiche, Consulente, Valigia, Wishlist, Agenda e Taglie. Li trovi tutti anche in Tu, nell'elenco del profilo.", acts: ["profilo", "valigia"] },
  { id: "taglie", q: "Come trovo la mia taglia?", on: ["taglie"], kw: "taglia taglie misure scarpe numero",
    a: "In Taglie inserisci le tue misure e ottieni una stima. Le taglie cambiano da marca a marca, quindi controlla sempre la tabella del negozio.", acts: ["taglie"] },
];

export const guideFor = (o: { weather: boolean; account: boolean }) =>
  GUIDE.filter((t) => !t.only || (t.only === "weather" ? o.weather : t.only === "noweather" ? !o.weather : o.account));

const STOP = new Set("come cosa quando quanto quale quali posso devo voglio faccio fare funziona sono questo questa della delle degli dello dalla nella miei perche serve servono trovo capisco vestito vestiti premium capi".split(" "));
const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z0-9]+/).filter((w) => w.length > 3 && !STOP.has(w));
const same = (a: string, b: string) => a === b || (a.length > 4 && b.length > 4 && a.slice(0, 5) === b.slice(0, 5));
/** Ricerca semplice nella guida, per quando l'AI non è disponibile: le parole rare pesano di più. */
export function searchGuide(text: string, list: GuideTopic[]): GuideTopic | null {
  const bags = list.map((t) => norm(t.q + " " + t.kw)), score = list.map(() => 0);
  for (const w of Array.from(new Set(norm(text)))) {
    const hit = bags.map((b) => b.some((x) => same(x, w))), n = hit.filter(Boolean).length;
    hit.forEach((h, i) => { if (h) score[i] += 1 / n; });
  }
  const top = Math.max(0, ...score);
  return top > 0 ? list[score.indexOf(top)] : null;
}
