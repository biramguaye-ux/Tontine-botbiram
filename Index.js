const express = require('express');
const axios = require('axios');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const app = express();
app.use(express.json());

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);
const TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_ID = process.env.WHATSAPP_PHONE_ID;
const VERIFY_TOKEN = process.env.VERIFY_TOKEN || 'tontine123';

app.get('/', (req, res) => res.send('Bot Tontine en ligne ✅'));

app.get('/webhook', (req, res) => {
  if (req.query['hub.verify_token'] === VERIFY_TOKEN) {
    return res.send(req.query['hub.challenge']);
  }
  res.sendStatus(403);
});

async function send(to, text) {
  try {
    await axios.post(`https://graph.facebook.com/v18.0/${PHONE_ID}/messages`, {
      messaging_product: 'whatsapp',
      to: to,
      text: { body: text }
    }, { headers: { Authorization: `Bearer ${TOKEN}` } });
  } catch (e) { console.log('Erreur envoi:', e.response?.data || e.message); }
}

app.post('/webhook', async (req, res) => {
  try {
    const msg = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (!msg) return res.sendStatus(200);
    const from = msg.from;
    const text = (msg.text?.body || '').trim().toLowerCase();
    console.log('Message de', from, ':', text);

    if (text === 'bonjour' || text === 'salut' || text === 'menu' || text === 'hi') {
      await send(from, `👋 Salam ${from} ! Bienvenue sur le Bot Tontine Familles & Amies\n\nTape :\n1️⃣ *solde* - voir ton solde\n2️⃣ *payer 10000* - enregistrer un paiement\n3️⃣ *membres* - voir les membres\n4️⃣ *tontine* - infos de la tontine`);
    }
    else if (text.startsWith('payer')) {
      const montant = parseInt(text.replace('payer','').trim()) || 10000;
      const { data: membre } = await supabase.from('membres').select('*').eq('numero_whatsapp', from).single();
      if (!membre) { await send(from, '❌ Tu n’es pas encore membre. Demande à Biram de t’ajouter.'); return res.sendStatus(200); }
      await supabase.from('paiements').insert({ membre_id: membre.id, tontine_id: membre.tontine_id, montant, statut: 'payé' });
      await send(from, `✅ Merci ${membre.nom} ! Paiement de ${montant} FCFA enregistré.`);
    }
    else if (text === 'solde') {
      const { data: membre } = await supabase.from('membres').select('*').eq('numero_whatsapp', from).single();
      if (!membre) { await send(from, '❌ Tu n’es pas membre.'); return res.sendStatus(200); }
      const { data: pays } = await supabase.from('paiements').select('montant').eq('membre_id', membre.id);
      const total = (pays || []).reduce((s, p) => s + p.montant, 0);
      await send(from, `💰 ${membre.nom}, ton total payé : ${total} FCFA`);
    }
    else if (text === 'membres') {
      const { data } = await supabase.from('membres').select('nom').eq('tontine_id', 1);
      await send(from, `👥 Membres :\n${(data || []).map((m,i)=> `${i+1}. ${m.nom}`).join('\n')}`);
    }
    else if (text === 'tontine') {
      const { data } = await supabase.from('tontines').select('*').eq('id', 1).single();
      await send(from, `🏦 Tontine : ${data?.nom}\nMontant par tour : ${data?.montant_par_tour} FCFA`);
    }
    else {
      await send(from, `Je n’ai pas compris. Tape *menu* pour voir les commandes.`);
    }
  } catch (e) { console.log(e); }
  res.sendStatus(200);
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Serveur sur port', PORT));
