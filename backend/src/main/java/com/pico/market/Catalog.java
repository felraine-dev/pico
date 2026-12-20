package com.pico.market;

import java.util.List;
import java.util.Locale;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

record Catalog(String symbol, String name, String sector, String about, String... aliases) {
    static final List<Catalog> ALL = List.of(
        new Catalog("SPY", "SPDR S&P 500 ETF", "ETF", "Tracks the S&P 500, a broad group of large US companies.", "S&P 500"),
        new Catalog("QQQ", "Invesco QQQ", "ETF", "Tracks the Nasdaq-100, which excludes financial companies.", "Nasdaq 100"),
        new Catalog("DIA", "SPDR Dow Jones Industrial Average ETF", "ETF", "Tracks the price-weighted Dow Jones Industrial Average."),
        new Catalog("AAPL", "Apple", "Technology", "Sells devices including the iPhone and Mac, alongside subscriptions and digital services.", "iPhone", "iPad", "MacBook", "Apple Music", "AirPods"),
        new Catalog("MSFT", "Microsoft", "Technology", "Develops software and operates cloud infrastructure for businesses and individuals.", "Xbox", "LinkedIn", "GitHub", "Windows", "Azure", "Minecraft", "Activision Blizzard"),
        new Catalog("NVDA", "NVIDIA", "Technology", "Designs processors and software for data centers, gaming and accelerated computing.", "GeForce", "RTX Graphics"),
        new Catalog("AMD", "Advanced Micro Devices", "Technology", "Designs processors for computers, servers and embedded systems.", "Ryzen", "Radeon"),
        new Catalog("GOOGL", "Alphabet", "Communication", "Operates Google Search, YouTube and Google Cloud. This symbol represents Class A shares.", "Google", "YouTube", "Android", "Waymo", "Gmail", "Google Maps", "Chrome"),
        new Catalog("META", "Meta Platforms", "Communication", "Runs Facebook, Instagram and WhatsApp and sells digital advertising.", "Facebook", "FB", "Instagram", "WhatsApp", "Threads", "Messenger", "Oculus"),
        new Catalog("NFLX", "Netflix", "Communication", "Offers streaming entertainment through subscriptions and ad-supported plans.", "Netflix Games"),
        new Catalog("AMZN", "Amazon", "Consumer", "Operates online stores, delivery networks and Amazon Web Services.", "AWS", "Amazon Web Services", "Twitch", "Whole Foods", "Audible", "Prime Video", "Kindle"),
        new Catalog("TSLA", "Tesla", "Consumer", "Manufactures electric vehicles and energy storage systems.", "Cybertruck"),
        new Catalog("COST", "Costco", "Consumer", "Operates membership warehouses and earns revenue from merchandise and membership fees.", "Kirkland Signature"),
        new Catalog("KO", "Coca-Cola", "Consumer", "Develops beverage brands and supplies concentrates to bottling partners.", "Coke", "Sprite", "Fanta"),
        new Catalog("JPM", "JPMorgan Chase", "Financials", "Provides banking, lending, investment and asset management services.", "Chase", "JP Morgan"),
        new Catalog("V", "Visa", "Financials", "Connects merchants and financial institutions through its payment network.", "Visa Direct"),
        new Catalog("JNJ", "Johnson & Johnson", "Healthcare", "Develops medicines and medical technology."),
        new Catalog("XOM", "Exxon Mobil", "Energy", "Produces oil and natural gas and refines fuels and chemicals.", "Exxon", "Mobil"),
        new Catalog("VOO", "Vanguard S&P 500 ETF", "ETF", "Tracks large US companies in the S&P 500.", "Vanguard SP500"),
        new Catalog("VTI", "Vanguard Total Stock Market ETF", "ETF", "Covers large, mid, small and micro-cap US stocks."),
        new Catalog("VXUS", "Vanguard Total International Stock ETF", "ETF", "Holds developed and emerging market stocks outside the US."),
        new Catalog("VT", "Vanguard Total World Stock ETF", "ETF", "Combines US and international equities in one fund."),
        new Catalog("VUG", "Vanguard Growth ETF", "ETF", "Focuses on large US growth companies."),
        new Catalog("VTV", "Vanguard Value ETF", "ETF", "Focuses on large US value stocks."),
        new Catalog("VGT", "Vanguard Information Technology ETF", "ETF", "Tracks US technology companies."),
        new Catalog("VYM", "Vanguard High Dividend Yield ETF", "ETF", "Holds stocks with comparatively high dividend yields."),
        new Catalog("VIG", "Vanguard Dividend Appreciation ETF", "ETF", "Focuses on companies with a history of raising dividends."),
        new Catalog("VEA", "Vanguard FTSE Developed Markets ETF", "ETF", "Invests in developed markets outside the US."),
        new Catalog("VWO", "Vanguard FTSE Emerging Markets ETF", "ETF", "Invests in companies based in emerging markets."),
        new Catalog("BND", "Vanguard Total Bond Market ETF", "ETF", "Tracks the broad US investment-grade bond market."),
        new Catalog("VNQ", "Vanguard Real Estate ETF", "ETF", "Invests in US real estate companies and trusts."),
        new Catalog("VB", "Vanguard Small-Cap ETF", "ETF", "Tracks smaller US companies."),
        new Catalog("VO", "Vanguard Mid-Cap ETF", "ETF", "Tracks mid-sized US companies."),
        new Catalog("IVV", "iShares Core S&P 500 ETF", "ETF", "Tracks the S&P 500.", "BlackRock"),
        new Catalog("IWM", "iShares Russell 2000 ETF", "ETF", "Tracks US small-cap stocks.", "BlackRock"),
        new Catalog("AGG", "iShares Core US Aggregate Bond ETF", "ETF", "Tracks US investment-grade bonds.", "BlackRock"),
        new Catalog("SCHD", "Schwab US Dividend Equity ETF", "ETF", "Tracks US dividend-paying stocks.", "Charles Schwab"),
        new Catalog("QQQM", "Invesco NASDAQ 100 ETF", "ETF", "Tracks the Nasdaq-100."),
        new Catalog("AVGO", "Broadcom", "Technology", "Supplies semiconductor and infrastructure software products.", "VMware"),
        new Catalog("ORCL", "Oracle", "Technology", "Sells database software, cloud services and enterprise applications.", "NetSuite"),
        new Catalog("CRM", "Salesforce", "Technology", "Offers software that helps teams manage customer relationships.", "Slack", "Tableau"),
        new Catalog("ADBE", "Adobe", "Technology", "Produces creative and document management software.", "Photoshop", "Illustrator", "Acrobat", "Lightroom"),
        new Catalog("INTC", "Intel", "Technology", "Designs and manufactures computer processors.", "Intel Core"),
        new Catalog("QCOM", "Qualcomm", "Technology", "Designs wireless chips and licenses communications technology.", "Snapdragon"),
        new Catalog("TXN", "Texas Instruments", "Technology", "Makes analog chips and embedded processors."),
        new Catalog("MU", "Micron Technology", "Technology", "Produces memory and storage chips.", "Crucial"),
        new Catalog("PLTR", "Palantir Technologies", "Technology", "Builds data analysis platforms for businesses and governments.", "Foundry", "Gotham"),
        new Catalog("IBM", "International Business Machines", "Technology", "Provides enterprise computing and consulting services.", "Red Hat"),
        new Catalog("CSCO", "Cisco Systems", "Technology", "Makes networking equipment and security software.", "Webex", "Splunk"),
        new Catalog("NOW", "ServiceNow", "Technology", "Builds software for automating enterprise workflows."),
        new Catalog("CRWD", "CrowdStrike", "Technology", "Offers cloud-based cybersecurity tools.", "Falcon"),
        new Catalog("PANW", "Palo Alto Networks", "Technology", "Provides network and cloud security products."),
        new Catalog("SNOW", "Snowflake", "Technology", "Provides cloud infrastructure for data storage and analysis."),
        new Catalog("NET", "Cloudflare", "Technology", "Offers website delivery, security and networking services."),
        new Catalog("DELL", "Dell Technologies", "Technology", "Sells computers, servers and storage systems.", "Alienware"),
        new Catalog("HPQ", "HP Inc.", "Technology", "Makes personal computers and printers.", "Hewlett Packard"),
        new Catalog("ACN", "Accenture", "Technology", "Provides consulting and technology services."),
        new Catalog("SHOP", "Shopify", "Technology", "Provides online stores and payment tools for merchants."),
        new Catalog("TSM", "Taiwan Semiconductor Manufacturing", "Technology", "Manufactures chips for other designers. US-listed depositary shares.", "TSMC"),
        new Catalog("ASML", "ASML Holding", "Technology", "Makes lithography equipment used in chip manufacturing."),
        new Catalog("DIS", "Walt Disney", "Communication", "Operates entertainment studios, streaming services and theme parks.", "Pixar", "Marvel", "Disney+", "Disney Plus", "ESPN", "Lucasfilm", "Star Wars", "Hulu"),
        new Catalog("CMCSA", "Comcast", "Communication", "Provides broadband and operates media and entertainment businesses.", "Xfinity", "NBCUniversal", "Peacock", "Universal Pictures"),
        new Catalog("T", "AT&T", "Communication", "Provides mobile and fiber connectivity."),
        new Catalog("VZ", "Verizon Communications", "Communication", "Provides wireless and broadband services."),
        new Catalog("TMUS", "T-Mobile US", "Communication", "Operates a US mobile network.", "Metro by T-Mobile"),
        new Catalog("RDDT", "Reddit", "Communication", "Runs online communities and sells advertising."),
        new Catalog("PINS", "Pinterest", "Communication", "Operates a visual discovery platform."),
        new Catalog("SNAP", "Snap", "Communication", "Runs a camera and messaging platform.", "Snapchat"),
        new Catalog("SPOT", "Spotify Technology", "Communication", "Streams music and podcasts."),
        new Catalog("RBLX", "Roblox", "Communication", "Hosts user-created games and virtual experiences."),
        new Catalog("WMT", "Walmart", "Consumer", "Runs retail stores, wholesale clubs and online marketplaces.", "Sam's Club"),
        new Catalog("TGT", "Target", "Consumer", "Operates retail stores and online shopping services."),
        new Catalog("HD", "Home Depot", "Consumer", "Sells home improvement materials and tools."),
        new Catalog("LOW", "Lowe's", "Consumer", "Sells building supplies and home products."),
        new Catalog("MCD", "McDonald's", "Consumer", "Operates and franchises restaurants.", "Big Mac"),
        new Catalog("SBUX", "Starbucks", "Consumer", "Runs coffee shops and sells packaged coffee."),
        new Catalog("YUM", "Yum! Brands", "Consumer", "Franchises quick-service restaurants.", "KFC", "Kentucky Fried Chicken", "Taco Bell", "Pizza Hut"),
        new Catalog("CMG", "Chipotle Mexican Grill", "Consumer", "Operates fast-casual restaurants."),
        new Catalog("NKE", "Nike", "Consumer", "Designs athletic shoes, clothing and equipment.", "Jordan", "Converse"),
        new Catalog("LULU", "Lululemon Athletica", "Consumer", "Designs athletic clothing and accessories."),
        new Catalog("PG", "Procter & Gamble", "Consumer", "Makes household and personal care products.", "Tide", "Gillette", "Pampers", "Oral-B"),
        new Catalog("PEP", "PepsiCo", "Consumer", "Sells beverages and packaged snacks.", "Pepsi", "Gatorade", "Doritos", "Lay's", "Mountain Dew"),
        new Catalog("MDLZ", "Mondelez International", "Consumer", "Makes packaged snacks and confectionery.", "Oreo", "Cadbury", "Ritz"),
        new Catalog("F", "Ford Motor", "Consumer", "Produces passenger and commercial vehicles.", "Lincoln", "Mustang"),
        new Catalog("GM", "General Motors", "Consumer", "Manufactures vehicles across multiple brands.", "Chevrolet", "Chevy", "Cadillac", "Buick", "GMC"),
        new Catalog("RIVN", "Rivian Automotive", "Consumer", "Designs and builds electric vehicles."),
        new Catalog("ABNB", "Airbnb", "Consumer", "Operates an accommodation marketplace."),
        new Catalog("BKNG", "Booking Holdings", "Consumer", "Operates travel booking marketplaces.", "Booking.com", "Agoda", "Priceline", "Kayak", "OpenTable"),
        new Catalog("EXPE", "Expedia Group", "Consumer", "Operates online travel services.", "Hotels.com", "Vrbo"),
        new Catalog("EBAY", "eBay", "Consumer", "Operates an online marketplace."),
        new Catalog("BAC", "Bank of America", "Financials", "Provides retail banking and investment services.", "Merrill Lynch"),
        new Catalog("WFC", "Wells Fargo", "Financials", "Offers banking and lending services."),
        new Catalog("C", "Citigroup", "Financials", "Provides consumer and institutional banking.", "Citibank"),
        new Catalog("GS", "Goldman Sachs", "Financials", "Provides investment banking and asset management.", "Marcus"),
        new Catalog("MS", "Morgan Stanley", "Financials", "Offers wealth management and investment banking.", "E-Trade"),
        new Catalog("MA", "Mastercard", "Financials", "Operates a global payment network."),
        new Catalog("AXP", "American Express", "Financials", "Issues cards and processes payments.", "Amex"),
        new Catalog("BLK", "BlackRock", "Financials", "Manages investment portfolios and funds.", "iShares"),
        new Catalog("SCHW", "Charles Schwab", "Financials", "Provides brokerage and investment services."),
        new Catalog("PYPL", "PayPal Holdings", "Financials", "Processes digital payments.", "Venmo", "Braintree"),
        new Catalog("XYZ", "Block", "Financials", "Builds payment systems for merchants and consumers.", "Square", "Cash App", "Afterpay"),
        new Catalog("HOOD", "Robinhood Markets", "Financials", "Operates a retail brokerage platform."),
        new Catalog("COIN", "Coinbase Global", "Financials", "Operates a digital asset exchange."),
        new Catalog("SOFI", "SoFi Technologies", "Financials", "Provides consumer banking and lending services."),
        new Catalog("LLY", "Eli Lilly", "Healthcare", "Develops medicines for metabolic disease and other conditions.", "Mounjaro", "Zepbound"),
        new Catalog("UNH", "UnitedHealth Group", "Healthcare", "Provides health coverage and healthcare services.", "Optum", "UnitedHealthcare"),
        new Catalog("PFE", "Pfizer", "Healthcare", "Develops medicines and vaccines."),
        new Catalog("ABBV", "AbbVie", "Healthcare", "Develops medicines in immunology and other fields.", "Humira", "Botox"),
        new Catalog("MRK", "Merck & Co.", "Healthcare", "Develops pharmaceuticals and vaccines.", "Keytruda"),
        new Catalog("ABT", "Abbott Laboratories", "Healthcare", "Supplies medical devices, diagnostics and nutrition products.", "FreeStyle Libre"),
        new Catalog("ISRG", "Intuitive Surgical", "Healthcare", "Makes robotic surgical systems.", "da Vinci"),
        new Catalog("CVS", "CVS Health", "Healthcare", "Provides pharmacy and health insurance services.", "Aetna"),
        new Catalog("CVX", "Chevron", "Energy", "Produces and refines oil and natural gas.", "Texaco"),
        new Catalog("COP", "ConocoPhillips", "Energy", "Explores for and produces oil and gas."),
        new Catalog("NEE", "NextEra Energy", "Utilities", "Operates electric utilities and power generation assets.", "Florida Power & Light"),
        new Catalog("DUK", "Duke Energy", "Utilities", "Supplies electricity and natural gas."),
        new Catalog("CAT", "Caterpillar", "Industrials", "Builds heavy machinery for construction and mining."),
        new Catalog("DE", "Deere & Company", "Industrials", "Makes agricultural machinery.", "John Deere"),
        new Catalog("BA", "Boeing", "Industrials", "Builds commercial aircraft and aerospace systems."),
        new Catalog("LMT", "Lockheed Martin", "Industrials", "Develops aerospace and defense systems."),
        new Catalog("RTX", "RTX Corporation", "Industrials", "Builds aircraft engines and aerospace systems.", "Raytheon", "Pratt & Whitney", "Collins Aerospace"),
        new Catalog("UPS", "United Parcel Service", "Industrials", "Delivers packages and manages logistics."),
        new Catalog("FDX", "FedEx", "Industrials", "Provides shipping and freight services."),
        new Catalog("UBER", "Uber Technologies", "Industrials", "Operates ride and delivery marketplaces.", "Uber Eats"),
        new Catalog("DAL", "Delta Air Lines", "Industrials", "Operates passenger and cargo flights."),
        new Catalog("UAL", "United Airlines Holdings", "Industrials", "Operates passenger and cargo flights."),
        new Catalog("PLD", "Prologis", "Real estate", "Owns logistics and warehouse properties."),
        new Catalog("O", "Realty Income", "Real estate", "Owns properties leased to commercial tenants."),
        new Catalog("AMT", "American Tower", "Real estate", "Owns communications infrastructure."),
        new Catalog("LIN", "Linde", "Materials", "Supplies industrial gases and engineering services."),
        new Catalog("FCX", "Freeport-McMoRan", "Materials", "Mines copper and other metals.")
    );

    static Catalog find(String symbol) {
        return ALL.stream().filter(c -> c.symbol.equalsIgnoreCase(symbol)).findFirst()
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    static String normalize(String value) {
        return value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    int rank(String query) {
        if (symbol.equalsIgnoreCase(query)) return 0;
        String normalized = normalize(name);
        if (normalized.equals(query)) return 1;
        int score = normalized.contains(query) || normalize(symbol).contains(query) ? 3 : 5;
        for (String alias : aliases) {
            String key = normalize(alias);
            if (key.equals(query)) return 2;
            if (key.contains(query)) score = Math.min(4, score);
        }
        return score;
    }
}
