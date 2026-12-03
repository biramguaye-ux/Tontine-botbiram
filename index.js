const { Telegraf } = require('telegraf');
const { createClient } = require('@supabase/supabase-js');
const 【entity-express¦canonical_name=express】 = require('【entity-express¦canonical_name=express】');
require('dotenv').config();

const app = 【entity-express¦canonical_name=express】();
app.get('/', (req, res) => res.send('Bot Tontine en ligne !'));
app.listen(process.env.PORT || 3000, () => console.log('Serveur OK'));

const bot = new Telegraf(process.env.BOT_TOKEN);
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

function codeAleatoire() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

bot.start((ctx) => {
  ctx.reply(`Bienvenue ${ctx.from.first_name} 👋\n\nBienvenue dans le Bot Tontine Biram !\n\n/menu - Voir le menu`);
});

bot.command('menu', (ctx) => {
  ctx.reply(`📋 MENU TONTINE\n\n/creer Nom Montant Places\nExemple : /creer Famille 10000 10\n\n/rejoindre CODE\nExemple : /rejoindre ABC123\n\n/mes_tontines - Mes tontines\n/solde - Mon solde\n/aide - Aide`);
});

bot.command('creer', async (ctx) => {
  const args = ctx.message.text.split(' ').slice(1);
  if (args.length < 3) return ctx.reply('Utilisation : /creer Nom Montant Places\nExemple : /creer Famille 10000 10');
  const [nom, montant, nb_places] = args;
  const code = codeAleatoire();
  const { data, error } = await supabase.from('tontines').insert({
    code, nom, montant: parseInt(montant), nb_places: parseInt(nb_places), createur_id: ctx.from.id
  }).select().single();
  if (error) return ctx.reply('Erreur : ' + error.message);
  await supabase.from('membres').insert({ tontine_id: data.id, telegram_id: ctx.from.id, first_name: ctx.from.first_name });
  ctx.reply(`✅ Tontine créée !\n\nNom : ${nom}\nMontant : ${montant} FCFA\nPlaces : ${nb_places}\nCode : ${code}\n\nPartage ce code : /rejoindre ${code}`);
});

bot.command('rejoindre', async (ctx) => {
  const code = ctx.message.text.split(' ')[1];
  if (!code) return ctx.reply('Utilisation : /rejoindre CODE\nExemple : /rejoindre ABC123');
  const { data: tontine } = await supabase.from('tontines').select('*').eq('code', code.toUpperCase()).single();
  if (!tontine) return ctx.reply('❌ Code introuvable.');
  const { error } = await supabase.from('membres').insert({ tontine_id: tontine.id, telegram_id: ctx.from.id, first_name: ctx.from.first_name });
  if (error) return ctx.reply('Tu es déjà dans cette tontine.');
  const { count } = await supabase.from('membres').select('*', { count: 'exact', head: true }).eq('tontine_id', tontine.id);
  ctx.reply(`✅ Tu as rejoint ${tontine.nom} !\nMontant : ${tontine.montant} FCFA\nMembres : ${count}/${tontine.nb_places}`);
});

bot.command('mes_tontines', async (ctx) => {
  const { data: mesMembres } = await supabase.from('membres').select('tontine_id').eq('telegram_id', ctx.from.id);
  if (!mesMembres || mesMembres.length === 0) return ctx.reply('Tu n\'as aucune tontine. Crée-en une avec /creer');
  const ids = mesMembres.map(m => m.tontine_id);
  const { data } = await supabase.from('tontines').select('*').in('id', ids);
  let msg = '📋 Tes tontines :\n\n';
  data.forEach(t => msg += `• ${t.nom} - ${t.montant} FCFA - Code: ${t.code}\n`);
  ctx.reply(msg);
});

bot.command('aide', (ctx) => ctx.reply('Envoie /menu pour voir toutes les commandes.'));
bot.command('solde', (ctx) => ctx.reply('Solde : 0 FCFA - Fonction paiement à venir.'));

bot.launch().then(() => console.log('Bot Telegram started !'));
