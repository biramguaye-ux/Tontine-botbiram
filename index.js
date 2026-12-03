const { Telegraf } = require('telegraf');
const { createClient } = require('@supabase/supabase-js');
const express = require('express');
require('dotenv').config();

const app = express();
app.get('/', (req, res) => res.send('Bot Tontine Telegram en ligne !'));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('Serveur sur port ' + PORT));

const bot = new Telegraf(process.env.BOT_TOKEN);
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_KEY);

bot.start(async (ctx) => {
  const user = ctx.from;
  // Enregistre l'utilisateur dans Supabase
  await supabase.from('users').upsert({
    telegram_id: user.id,
    username: user.username || '',
    first_name: user.first_name || ''
  }, { onConflict: 'telegram_id' });

  ctx.reply(
    `Bienvenue ${user.first_name} 👋\n\nBienvenue dans le Bot Tontine Biram !\n\nCommandes :\n/start - Accueil\n/menu - Voir le menu\n/aide - Aide`
  );
});

bot.command('menu', (ctx) => {
  ctx.reply(
    `📋 MENU TONTINE\n\n1. /creer - Créer une tontine\n2. /rejoindre - Rejoindre une tontine\n3. /solde - Voir mon solde\n4. /aide - Aide`
  );
});

bot.command('aide', (ctx) => {
  ctx.reply('Pour commencer, envoie /start puis /menu. Si tu as un problème, contacte l\'admin.');
});

bot.command('creer', (ctx) => {
  ctx.reply('Fonction créer une tontine : en construction. Dis-moi le nom et le montant que tu veux.');
});

bot.command('solde', async (ctx) => {
  const { data } = await supabase.from('users').select('*').eq('telegram_id', ctx.from.id).single();
  ctx.reply(data ? `Ton solde : ${data.solde || 0} FCFA` : 'Compte non trouvé, envoie /start');
});

bot.launch().then(() => console.log('Bot Telegram started !'));
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
