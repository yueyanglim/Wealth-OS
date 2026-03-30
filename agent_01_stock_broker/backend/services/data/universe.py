from __future__ import annotations


def get_us_universe() -> list[str]:
    """Return ~50 quality US dividend/growth stocks and ETF proxies."""
    return [
        # Big Tech / Growth
        "AAPL", "MSFT", "GOOGL", "AMZN", "META",
        # Healthcare / Pharma
        "JNJ", "PFE", "ABBV", "MRK", "UNH",
        # Consumer Staples
        "KO", "PG", "PEP", "CL", "GIS",
        # Financials
        "JPM", "BAC", "WFC", "BRK-B", "GS",
        # Payments
        "V", "MA", "AXP",
        # Telecoms
        "T", "VZ",
        # Energy
        "XOM", "CVX", "COP",
        # Consumer Discretionary / Retail
        "MCD", "WMT", "TGT", "HD", "LOW", "COST",
        # Industrials
        "HON", "MMM", "CAT", "DE",
        # Utilities
        "NEE", "DUK", "SO",
        # REITs (including ETF proxy)
        "O", "STAG", "AMT", "PLD",
        # ETF proxies for diversified exposure
        "VNQ", "SPY", "QQQ",
        # Semiconductor
        "NVDA", "TSM", "AVGO",
        # Other quality
        "BLK", "LMT",
    ]


def get_my_universe() -> list[str]:
    """Return ~50 Malaysian Bursa tickers."""
    return [
        # Banks
        "1155.KL",  # Maybank
        "1023.KL",  # CIMB
        "1295.KL",  # Public Bank
        "5819.KL",  # Hong Leong Bank
        "1082.KL",  # Hong Leong Financial
        "2488.KL",  # Alliance Bank
        "5258.KL",  # Affin Bank
        "1015.KL",  # AMMB Holdings
        # Utilities / Energy
        "5347.KL",  # Tenaga Nasional
        "3786.KL",  # Petronas Gas
        "5183.KL",  # Petronas Dagangan
        "5681.KL",  # Petronas Chemicals
        # Telecoms
        "6888.KL",  # Axiata
        "6947.KL",  # Maxis
        "6012.KL",  # Digi / CelcomDigi
        # Gaming / Leisure
        "4715.KL",  # Genting
        "3182.KL",  # Genting Malaysia
        # Healthcare
        "6033.KL",  # IHH Healthcare
        "0166.KL",  # KPJ Healthcare
        # Gloves
        "7293.KL",  # Hartalega
        "5168.KL",  # Harta (same as above — alt code)
        "7277.KL",  # Top Glove
        # REITs
        "5225.KL",  # IGB REIT
        "5227.KL",  # Pavilion REIT
        "5176.KL",  # KLCC REIT
        "5235.KL",  # CapitaLand Malaysia Mall Trust
        "5123.KL",  # Sunway REIT
        # Conglomerates / Diversified
        "4197.KL",  # Sime Darby
        "2828.KL",  # Sime Darby Plantation
        "3816.KL",  # MISC
        "3026.KL",  # YTL Corp
        "4677.KL",  # YTL Power
        # Construction / Property
        "1066.KL",  # RHB Bank
        "1961.KL",  # IOI Corp
        "2445.KL",  # IOI Properties
        "1147.KL",  # Kuala Lumpur Kepong (KLK)
        # Retail / Consumer
        "5075.KL",  # Padini
        "5099.KL",  # Bonia
        # Technology (local)
        "0126.KL",  # MY EG Services
        "0082.KL",  # Iris Corp
        # Insurance
        "1163.KL",  # Allianz Malaysia
        # Logistics / Ports
        "4863.KL",  # Westports
        "5014.KL",  # MMC Corp
        # Cement / Materials
        "1961.KL",  # IOI Corp (already listed — covers palm oil too)
        "3794.KL",  # Lafarge Malaysia
        # Other large-caps
        "5139.KL",  # Bursa Malaysia
        "6491.KL",  # Telekom Malaysia
        "4065.KL",  # PPB Group
        "2291.KL",  # Dialog Group
    ]


def get_full_universe() -> list[str]:
    """Return combined US + MY universe with deduplication."""
    combined = get_us_universe() + get_my_universe()
    seen: set[str] = set()
    unique: list[str] = []
    for ticker in combined:
        if ticker not in seen:
            seen.add(ticker)
            unique.append(ticker)
    return unique
