import spanish from "./es";
import filipino from "./fil";
import { useTheme } from "@/providers/ThemeProvider";
const french = {
  Menu: "Menu",
  "Alert condition": "Condition de l’alerte",
  "Target in USD": "Seuil en USD",
  Page: "Page",
  "Watchlist pages": "Pages de la liste de suivi",
  "Insight pages": "Pages d’analyse",
  "Notification pages": "Pages de notifications",
  "Send question": "Envoyer la question",
  "Pico conversation": "Conversation avec Pico",
  "Compare with": "Comparer avec",
  "Chart period": "Période du graphique",
  "Closing prices": "Cours de clôture",
  "Listing type": "Type de titre",
  Sector: "Secteur",
  "Sort by": "Trier par",
  "Matching investments": "Placements correspondants",
  "Portfolio value history": "Historique de la valeur du portefeuille",
  "e.g. Long-term savings": "Ex. Épargne à long terme",
  "Latest 50": "50 dernières",
  notifications: "notifications",
  "Gained at least 3% from the previous close":
    "Hausse d’au moins 3 % depuis la clôture précédente",
  "Lost at least 3% from the previous close":
    "Baisse d’au moins 3 % depuis la clôture précédente",
  "Reached or exceeded": "A atteint ou dépassé",
  "Reached or fell below": "A atteint ou franchi à la baisse",
  "No price alert": "Aucune alerte de prix",
  "All listings": "Tous les titres",
  Stocks: "Actions",
  ETFs: "ETF",
  "Nasdaq directory": "Répertoire du Nasdaq",
  "Offline collection": "Sélection hors ligne",
  listing: "titre",
  listings: "titres",
  result: "résultat",
  results: "résultats",
  "What moved most?": "Quels titres ont le plus varié ?",
  "Show my alerts": "Afficher mes alertes",
  "How do alerts work?": "Comment fonctionnent les alertes ?",
  "Add a stock or ETF to your watchlist to get started.":
    "Ajoutez une action ou un ETF à votre liste de suivi pour commencer.",
  "You have no active price alerts.":
    "Vous n’avez aucune alerte de prix active.",
  "No comparable prices match that request.":
    "Aucun prix comparable pour cette demande.",
  "I can explain recorded changes and alert settings. I can’t predict prices or recommend trades.":
    "Je peux expliquer les variations passées et les alertes. Je ne peux pas prédire les prix ni conseiller de transactions.",
  "Try a watched ticker, “What moved most?” or “Show my alerts”.":
    "Essayez un symbole suivi ou choisissez une question suggérée.",
  "Pico checks the latest available daily bar while you use Pico. A price alert fires once when the condition is met, even if it’s already met at the first check. Delays and caching apply.":
    "Pico vérifie le dernier cours journalier disponible pendant votre utilisation de Pico. L’alerte se déclenche une seule fois, même si le seuil est déjà atteint à la première vérification. Les données peuvent être différées ou mises en cache.",
  "{price} ({change}) on {date}, compared with {previous} at the previous close.":
    "{price} ({change}) le {date}, contre {previous} à la clôture précédente.",
  Open: "Ouverture",
  "Previous close": "Clôture précédente",
  "Day range": "Fourchette du jour",
  "52-week range": "Fourchette sur 52 semaines",
  "Average volume": "Volume moyen",
  "P/E ratio": "Ratio cours/bénéfice",
  "Earnings per share": "Bénéfice par action",
  "Net margin": "Marge nette",
  "The price-to-earnings ratio divides the share price by annual earnings per share. A P/E of 20 means investors pay $20 per dollar of annual earnings. A loss can make this comparison misleading.":
    "Le cours de l’action est divisé par le bénéfice annuel par action. Un ratio de 20 signifie que les investisseurs paient 20 $ par dollar de bénéfice annuel. En cas de perte, ce ratio peut induire en erreur.",
  "Profit attributable to common shareholders divided by the weighted average share count.":
    "Le bénéfice attribuable aux actionnaires ordinaires divisé par le nombre moyen pondéré d’actions.",
  "The share of revenue left after expenses and taxes. A margin of 10% means $10 in profit for every $100 of revenue.":
    "La part du chiffre d’affaires qui reste après les charges et les impôts. Une marge de 10 % équivaut à 10 $ de bénéfice pour 100 $ de chiffre d’affaires.",
  "The first recorded trade price in this daily bar.":
    "Le premier prix enregistré pendant cette séance.",
  "The closing price of the preceding session. Pico uses it to calculate the daily percentage change.":
    "Le cours de clôture de la séance précédente. Pico l’utilise pour calculer la variation quotidienne en pourcentage.",
  "The lowest and highest prices recorded in this daily bar.":
    "Les cours le plus bas et le plus élevé de la séance.",
  "The number of shares traded in this session. One share can trade many times.":
    "Le nombre d’actions échangées pendant la séance. Une action peut être échangée plusieurs fois.",
  "The lowest and highest prices in up to 52 weeks of available history. These are historical observations, not price targets.":
    "Les cours extrêmes observés sur 52 semaines au maximum. Ces valeurs historiques ne sont pas des objectifs de cours.",
  "The average daily share volume over the last 30 available sessions. Compare it with today’s volume to gauge activity.":
    "Le volume quotidien moyen des 30 dernières séances disponibles. Comparez-le au volume du jour pour évaluer l’activité.",
  "An exchange-traded fund holds a basket of investments. These three funds follow different US indexes. Their share prices differ from index levels.":
    "Un fonds coté en bourse détient plusieurs placements. Ces trois fonds suivent différents indices américains. Leur cours diffère du niveau de l’indice.",
  "The percentage difference between the last two daily closing prices. The small charts show recent daily closes and each has its own scale.":
    "Variation en pourcentage entre les deux dernières clôtures. Chaque graphique utilise sa propre échelle.",
  "Money in this portfolio that is available to invest or withdraw.":
    "Somme disponible pour investir ou effectuer un retrait.",
  "Deposits minus withdrawals. Moving your own money in or out does not count as investment profit.":
    "Dépôts moins retraits. Ces mouvements ne constituent pas un bénéfice.",
  "Profit or loss on shares you sold. Pico subtracts selling fees and the cost of those shares from the sale proceeds.":
    "Résultat sur les titres vendus après déduction des frais de vente et du coût des titres.",
  "Profit or loss on shares you still own. This changes as prices move.":
    "Résultat sur les titres encore détenus. Il varie avec les cours.",
  "Payments you recorded from companies or funds you own.":
    "Versements enregistrés provenant des sociétés ou fonds détenus.",
  "Your remaining cost basis divided by the number of shares you own.":
    "Coût de revient restant divisé par le nombre de titres détenus.",
  "The purchase cost of the shares you still own, including buy fees. Pico uses the average cost when you sell part of a holding.":
    "Coût des titres encore détenus, frais d’achat inclus. Pico utilise le coût moyen pour les ventes partielles.",
  "The current value of these shares minus their cost basis. This is also called unrealized profit or loss.":
    "Valeur actuelle des titres moins leur coût de revient. C’est le résultat latent.",
  "Pico adds the purchase and buy fee to your existing cost basis, then divides by the combined number of shares.":
    "Pico ajoute l’achat et les frais au coût de revient initial et divise le résultat par le nombre total de titres.",
  "Compare your portfolio with an ETF over the same dates. Pico treats deposits as available at the start of each interval and withdrawals as leaving at the end.":
    "Comparez votre portefeuille à un ETF sur la même période. Pico comptabilise les dépôts au début de chaque intervalle et les retraits à la fin.",
  Technology: "Technologie",
  Financials: "Finance",
  Healthcare: "Santé",
  Energy: "Énergie",
  Consumer: "Consommation",
  Unclassified: "Non classé",
  "Average cost includes purchase fees. Each sale releases a proportional share of that cost. Realized profit subtracts that cost and sale fees from proceeds. Open profit compares the latest available close with the remaining cost.":
    "Le coût moyen inclut les frais d’achat. Chaque vente déduit une part proportionnelle de ce coût et les frais de vente du produit de la vente. Le résultat latent compare la dernière clôture au coût restant.",
  "Total gain includes dividends and excludes net deposits. Its percentage uses positive net deposits as the denominator. Realized and open percentages use sold and remaining cost basis respectively. Percentages are omitted when the denominator is zero or negative. Quotes can be delayed or from different days. Record split-adjusted quantities and prices manually. These estimates are for tracking only.":
    "Le gain total inclut les dividendes et exclut les dépôts nets. Son pourcentage se base sur les dépôts nets positifs. Les résultats réalisé et latent se rapportent aux coûts des titres vendus et détenus. Les pourcentages sans base positive sont omis. Les cours peuvent être différés ou de dates différentes. Ajustez les prix et quantités pour les fractionnements. Ces estimations servent uniquement au suivi.",
  "Remove this transaction and recalculate balances? This cannot be undone.":
    "Supprimer cette opération et recalculer les soldes ? Cette action est irréversible.",
  "Search by company, brand or ticker and enter your executed price.":
    "Recherchez une société, une marque ou un symbole et indiquez le prix d’exécution.",
  "Use the amount credited or withdrawn.":
    "Saisissez le montant crédité ou retiré.",
  "From {count} companies with prices. Changes compare the latest two daily closes.":
    "Les variations de {count} sociétés sont calculées entre les deux dernières clôtures.",
  "Record deposit": "Enregistrer le dépôt",
  "Record withdrawal": "Enregistrer le retrait",
  "Record buy": "Enregistrer l’achat",
  "Record sell": "Enregistrer la vente",
  "Record dividend": "Enregistrer le dividende",
  "Check your current password.": "Vérifiez votre mot de passe actuel.",
  "Please check your details.": "Vérifiez les informations saisies.",
  "Service unavailable. Please retry.": "Service indisponible. Réessayez.",

  Settings: "Paramètres",
  "Settings sections": "Rubriques des paramètres",
  "Settings section": "Rubrique des paramètres",
  Profile: "Profil",
  Appearance: "Apparence",
  Security: "Sécurité",
  Notifications: "Notifications",
  Dashboard: "Tableau de bord",
  "Language & region": "Langue et région",
  "About Pico": "À propos de Pico",
  "Choose a theme. Pico saves it automatically.":
    "Choisissez un thème. Pico l’enregistre automatiquement.",
  "Pico helps you explore US markets and track investments. Portfolio entries and planner scenarios never place orders.":
    "Pico vous aide à explorer les marchés américains et à suivre vos placements. Les opérations saisies et les simulations ne passent aucun ordre.",
  "Market data may be delayed or illustrative. Check the source and date shown with each price.":
    "Les données de marché peuvent être différées ou fictives. Vérifiez la source et la date de chaque cours.",
  "Project and license ↗": "Projet et licence ↗",
  "Change password": "Modifier le mot de passe",
  "Use at least 12 characters. Changing your password signs you out on every device.":
    "Utilisez au moins 12 caractères. Le changement de mot de passe déconnecte tous vos appareils.",
  "Current password": "Mot de passe actuel",
  "New password": "Nouveau mot de passe",
  "Confirm new password": "Confirmer le nouveau mot de passe",
  "Your new passwords don’t match.":
    "Les deux mots de passe ne correspondent pas.",
  "Choose a different password.": "Choisissez un autre mot de passe.",
  "Try a shorter password. Some characters take up extra space.":
    "Essayez un mot de passe plus court. Certains caractères occupent plus de place.",
  "Active sessions": "Sessions actives",
  "Checking sessions…": "Vérification des sessions…",
  "Retry loading sessions": "Réessayer de charger les sessions",
  "Signed in": "Connexion le",
  "· Expires": "· Expiration à",
  "This session": "Session actuelle",
  "Other session": "Autre session",
  "Sign out session": "Fermer la session",
  "Sign out everywhere": "Se déconnecter partout",
  "Sign out of all Pico sessions, including this one?":
    "Fermer toutes les sessions Pico, y compris celle-ci ?",
  "Full name": "Nom complet",
  "Email address": "Adresse e-mail",
  "Show first on the dashboard": "Afficher en premier sur le tableau de bord",
  Gainers: "Hausses",
  Losers: "Baisses",
  "Default stock chart period": "Période par défaut des graphiques",
  "Date and number format": "Format des dates et des nombres",
  "Format preview": "Aperçu du format",
  "Interface language": "Langue de l’interface",
  "Prices remain in USD and trading dates stay on the US market calendar.":
    "Les prix restent en dollars américains et les dates suivent le calendrier boursier américain.",
  "Save changes": "Enregistrer les modifications",
  Saved: "Enregistré",
  "Advanced mode": "Mode avancé",
  "Hide inline explanations beside financial terms. Leave this off for beginner guidance.":
    "Masquer les explications des termes financiers. Désactivez cette option pour afficher les conseils aux débutants.",
  "Price alerts": "Alertes de prix",
  "Pause or resume checks for your saved watchlist targets. Paused targets stay saved.":
    "Suspendez ou reprenez la surveillance des seuils de votre liste de suivi. Les seuils restent enregistrés.",
  "Daily moves": "Variations quotidiennes",
  "Receive in-app notifications when a watched investment moves 3% or more.":
    "Recevez une notification dans Pico lorsqu’un titre suivi varie d’au moins 3 %.",
  "English (US)": "Anglais (États-Unis)",
  "English (UK)": "Anglais (Royaume-Uni)",
  "English (Philippines)": "Anglais (Philippines)",
  "German (Germany)": "Allemand (Allemagne)",
  "Spanish (Spain)": "Espagnol (Espagne)",
  "French (France)": "Français (France)",
  "Log out": "Se déconnecter",
  Markets: "Marchés",
  Watchlist: "Liste de suivi",
  Portfolios: "Portefeuilles",
  Analytics: "Analyses",
  "Trade Planner": "Simulateur",
  Transactions: "Opérations",
  "Pico Assistant": "Assistant Pico",
  "Collapse sidebar": "Réduire la barre latérale",
  "Expand sidebar": "Développer la barre latérale",
  "Open notifications": "Ouvrir les notifications",
  " unread notifications": " notifications non lues",
  "Hello,": "Bonjour,",
  "US market overview": "Aperçu du marché américain",
  "No matching stocks in this group.":
    "Aucun titre correspondant dans ce groupe.",
  "Explore markets": "Explorer les marchés",
  "Recently viewed": "Consultés récemment",
  "Why can two funds move in opposite directions?":
    "Pourquoi deux fonds peuvent-ils évoluer en sens inverse ?",
  "Each fund holds a different mix of companies. A move in technology shares may affect one fund more than another. Open a fund above to see what it tracks.":
    "Chaque fonds regroupe des sociétés différentes. Une variation des valeurs technologiques peut davantage affecter un fonds que l’autre. Sélectionnez un fonds pour découvrir son indice.",
  "All sectors": "Tous les secteurs",
  "Best match": "Pertinence",
  "Symbol A–Z": "Symbole A–Z",
  "Highest price": "Cours le plus élevé",
  "Biggest rise": "Plus forte hausse",
  "Biggest fall": "Plus forte baisse",
  "No matches in this collection.": "Aucun résultat dans cette sélection.",
  "Clear filters": "Effacer les filtres",
  "Search US stocks and ETFs by name, brand or ticker.":
    "Recherchez des actions américaines et des ETF par nom, marque ou symbole.",
  Directory: "Répertoire",
  "Featured prices": "Cours à la une",
  "Daily movers": "Variations du jour",
  "Search results": "Résultats de recherche",
  "Search across US listings.":
    "Recherche parmi les titres cotés aux États-Unis.",
  "Company, brand or ticker": "Société, marque ou symbole",
  Unavailable: "Indisponible",
  "Try again": "Réessayer",
  "Matched on": "Correspondance",
  "Enter a company name or ticker.":
    "Saisissez un nom de société ou un symbole.",
  "Open a listing for details. Prices are available for selected symbols.":
    "Sélectionnez un titre pour afficher ses détails. Les cours sont disponibles pour certains titres.",
  "No matches. Try a different name or ticker.":
    "Aucun résultat. Essayez un autre nom ou symbole.",
  Previous: "Précédent",
  Next: "Suivant",
  "Still showing": "Affichage actuel",
  "Too few prices for this period.": "Pas assez de cours pour cette période.",
  "Trading activity": "Activité boursière",
  "Company fundamentals": "Données fondamentales",
  "Finnhub · Trailing 12 months · Retrieved":
    "Finnhub · 12 derniers mois · Consulté le",
  "daily change": "variation du jour",
  "· USD · Daily close": "· USD · Clôture quotidienne",
  "Charts by": "Graphiques par",
  ". For education only.": ". À titre pédagogique uniquement.",
  "Pricing unavailable for this symbol.": "Cours indisponible pour ce titre.",
  "Daily change": "Variation du jour",
  "Your watchlist": "Votre liste de suivi",
  "Ask Pico": "Demander à Pico",
  "Cancel alert": "Annuler l’alerte",
  "At or above": "Supérieur ou égal à",
  "At or below": "Inférieur ou égal à",
  "Save alert": "Enregistrer l’alerte",
  "One alert per symbol. It fires once, even if the first check already meets your target.":
    "Une alerte par titre. Elle se déclenche une seule fois, même si le seuil est atteint dès la première vérification.",
  "/ 20 watched": "/ 20 suivis",
  "No featured matches. Try Apple or VOO.":
    "Aucun résultat. Essayez Apple ou VOO.",
  "Follow your first company": "Suivez votre première société",
  "Search above or add a symbol from its stock page. Pico will flag daily moves of 3% or more.":
    "Recherchez un titre ou ajoutez-le depuis sa fiche. Pico peut signaler les variations d’au moins 3 %.",
  "Browse featured prices": "Voir les cours à la une",
  "Price unavailable": "Cours indisponible",
  "Pico checks the latest available daily bars while you use Pico. Prices may be cached for three minutes. Daily moves of 3% or more appear in":
    "Pico vérifie les derniers cours pendant votre utilisation de Pico. Les cours peuvent être conservés trois minutes. Les variations d’au moins 3 % apparaissent dans",
  "Ask about a watched ticker, daily changes or price alerts. Replies use simple rules and stay on this page.":
    "Posez une question en anglais sur un titre suivi, une variation ou une alerte. Les réponses suivent des règles simples et restent sur cette page.",
  "Watchlist insights": "Analyse de la liste de suivi",
  "Add a symbol to": "Ajoutez un titre à",
  "your watchlist": "votre liste de suivi",
  "to see daily changes here.": "pour voir les variations ici.",
  "No notifications yet.": "Aucune notification pour le moment.",
  "Manage your watchlist and alerts":
    "Gérer votre liste de suivi et vos alertes",
  "· Daily bar": "· Cours quotidien",
  "Mark as read": "Marquer comme lu",
  "· USD · Daily bars": "· USD · Cours quotidiens",
  "Remove from watchlist": "Retirer de la liste",
  "Add to watchlist": "Ajouter à la liste",
  "Find a featured stock or ETF": "Rechercher une action ou un ETF",
  "Ask about your watchlist": "Question en anglais sur votre liste",
  "Set price alert": "Définir une alerte",
  Edit: "Modifier",
  Delete: "Supprimer",
  Cancel: "Annuler",
  Portfolio: "Portefeuille",
  "View holdings": "Voir les positions",
  "New portfolio": "Nouveau portefeuille",
  "Give your portfolio a name you’ll recognize when recording transactions.":
    "Choisissez un nom facile à reconnaître lors de la saisie des opérations.",
  "Portfolio name": "Nom du portefeuille",
  "Create portfolio": "Créer le portefeuille",
  "Track your investments in USD. Entries are private records and never place orders.":
    "Suivez vos placements en USD. Vos opérations sont privées et ne passent aucun ordre.",
  "Record transaction": "Ajouter une opération",
  "View analytics": "Voir les analyses",
  "Portfolio value": "Valeur du portefeuille",
  "Total gain or loss ·": "Gain ou perte totale ·",
  "Start with a deposit": "Commencez par un dépôt",
  "Record cash before adding a purchase. You can use the same date for both.":
    "Enregistrez un dépôt avant votre achat. Les deux peuvent avoir la même date.",
  "Add your first entry": "Ajouter la première opération",
  Holdings: "Positions",
  "No shares held.": "Aucune position.",
  Holding: "Position",
  "Market price": "Cours du marché",
  Value: "Valeur",
  shares: "titres",
  "How Pico calculates your results": "Comment Pico calcule vos résultats",
  "Choose or create a portfolio": "Sélectionner ou créer un portefeuille",
  Cash: "Liquidités",
  "Net deposits": "Dépôts nets",
  "Realized P&L": "Résultat réalisé",
  "Unrealized P&L": "Résultat latent",
  Dividends: "Dividendes",
  "Avg. cost": "Coût moyen",
  "Cost basis": "Coût de revient",
  "Open P&L": "Résultat latent",
  Symbol: "Symbole",
  "Available cash ·": "Liquidités disponibles ·",
  Shares: "Nombre de titres",
  "Fee (USD)": "Frais (USD)",
  "Manual record only.": "Saisie manuelle uniquement.",
  "Same-day entries follow the order you add them.":
    "Les opérations du même jour suivent l’ordre de saisie.",
  History: "Historique",
  "Start with a deposit to fund your first purchase.":
    "Effectuez un dépôt pour financer votre premier achat.",
  Fee: "Frais",
  "Confirm removal": "Confirmer la suppression",
  "Record a transaction": "Enregistrer une opération",
  "Edit transaction": "Modifier l’opération",
  "Price per share": "Prix unitaire",
  Amount: "Montant",
  Deposit: "Dépôt",
  Withdrawal: "Retrait",
  Buy: "Achat",
  Sell: "Vente",
  Dividend: "Dividende",
  "Value history": "Évolution de la valeur",
  "Allocation by asset": "Répartition par actif",
  "Latest available closes ·": "Dernières clôtures disponibles ·",
  ". Weekends and market holidays use the previous available close.":
    ". Les week-ends et jours de fermeture, Pico utilise la dernière clôture disponible.",
  "Recent transactions are included in your balance. The chart will reflect them when new closes arrive.":
    "Les opérations récentes figurent dans le solde. Le graphique sera actualisé aux prochaines clôtures.",
  "Missing closing prices for": "Cours de clôture manquants pour",
  ". Totals and allocation need a price for every holding. Cash and recorded costs are still available.":
    ". Les totaux et la répartition nécessitent tous les cours. Les liquidités et les coûts restent disponibles.",
  "The chart will appear when two dates have complete prices. Your recorded transaction prices stay unchanged.":
    "Le graphique apparaîtra dès que deux dates disposeront de tous les cours. Les prix saisis restent inchangés.",
  "Recent daily values include deposits and withdrawals. Select a date to inspect it.":
    "Les valeurs incluent les dépôts et retraits. Sélectionnez une date pour plus de détails.",
  "One matching date so far. Check back after the next close with complete prices.":
    "Une seule date commune pour le moment. Revenez après la prochaine clôture avec des cours complets.",
  "No matching dates yet. The chart needs two dates with both a portfolio value and a benchmark price. For a new portfolio, check back after two weekday closes.":
    "Aucune date commune pour le moment. Il faut deux dates avec une valeur du portefeuille et un cours de référence. Pour un nouveau portefeuille, revenez après deux clôtures en semaine.",
  "Both start at 0% on the first shared close. Portfolio returns exclude deposits and withdrawals and include recorded dividends.":
    "Les courbes partent de 0 % à la première clôture commune. Le rendement exclut les dépôts et retraits et inclut les dividendes enregistrés.",
  "shows price changes only.": "indique uniquement la variation du cours.",
  "Record your first transaction to see analytics.":
    "Enregistrez votre première opération pour voir les analyses.",
  "Add an entry": "Ajouter une opération",
  "Performance vs.": "Performance face à",
  "Open holdings by return": "Positions par rendement",
  "Highest to lowest gain on remaining cost, excluding dividends. Holding periods vary.":
    "Rendement décroissant sur le coût restant, hors dividendes. Les durées de détention varient.",
  "No open holdings.": "Aucune position ouverte.",
  "Dividend income": "Revenus de dividendes",
  Lifetime: "Depuis le début",
  "No dividends recorded.": "Aucun dividende enregistré.",
  "Allocation needs a positive total and prices for all holdings.":
    "La répartition nécessite un total positif et un cours pour chaque position.",
  "Sector allocation": "Répartition par secteur",
  "ETFs are grouped together. Their underlying companies may overlap with your stocks.":
    "Les ETF sont regroupés. Ils peuvent inclure des actions que vous détenez aussi directement.",
  "Your largest holding,": "Votre principale position,",
  ", accounts for": ", représente",
  "% of your portfolio including cash.":
    "% du portefeuille, liquidités comprises.",
  Benchmark: "Indice de référence",
  "Profit or loss after fees": "Gain ou perte après frais",
  "% return on total cost": "% de rendement sur le coût total",
  "Add a sale price to estimate profit or loss.":
    "Ajoutez un prix de vente pour estimer le résultat.",
  "Try a hypothetical purchase in USD. Nothing is saved to your portfolio and no orders are placed.":
    "Simulez un achat en USD. Aucun ordre ne sera passé et votre portefeuille restera inchangé.",
  "Share count rounds down to six decimal places to stay within budget.":
    "La quantité est arrondie à six décimales par défaut pour respecter le budget.",
  "Include shares I already own": "Inclure mes titres existants",
  "What if I sell?": "Et si je vends ?",
  "Optional. Enter your own price for selling the entire position.":
    "Facultatif. Saisissez un prix de vente pour la totalité de la position.",
  "Try an example": "Essayer un exemple",
  Reset: "Réinitialiser",
  "Scenario summary": "Résumé de la simulation",
  "Enter a purchase and select Calculate to see your position size, total cost and average cost per share.":
    "Saisissez un achat et sélectionnez Calculer pour voir la quantité, le coût total et le coût moyen.",
  "By shares": "Par quantité",
  "By budget": "Par budget",
  "Shares to buy": "Quantité à acheter",
  "Purchase including fee": "Achat avec frais",
  "Budget left": "Budget restant",
  "Total shares": "Quantité totale",
  "Total cost basis": "Coût de revient total",
  "Average cost per share": "Coût moyen par titre",
  "Net sale proceeds": "Produit net de la vente",
  "Budget including fee": "Budget avec frais",
  "Buy price per share": "Prix d’achat unitaire",
  "Buy fee": "Frais d’achat",
  "Existing shares": "Titres existants",
  "Existing total cost basis": "Coût de revient total existant",
  "Sale price per share": "Prix de vente unitaire",
  "Sale fee": "Frais de vente",
  "Calculating…": "Calcul en cours…",
  Calculate: "Calculer",
  "Average cost": "Coût moyen",
};
const dictionaries: Record<string, Record<string, string>> = {
  fr: french,
  es: spanish satisfies typeof french,
  fil: filipino satisfies typeof french,
};
export function useText() {
  const { session } = useTheme();
  const translations = dictionaries[session?.user.language ?? "en"];
  return (key: string): string =>
    translations && Object.hasOwn(translations, key) ? translations[key] : key;
}
