"""AP Police station catalog — NTR, Krishna, Guntur complete; other districts per manifest."""

from __future__ import annotations

# (display_name, station_code) per district
NTR_STATIONS = [
    ("1 Town", "NTR_1TOWN"),
    ("2 Town", "NTR_2TOWN"),
    ("3 Town", "NTR_3TOWN"),
    ("4 Town", "NTR_4TOWN"),
    ("5 Town", "NTR_5TOWN"),
    ("Labbipet", "NTR_LABBI"),
    ("Patamata", "NTR_PATAM"),
    ("Suryarao Peta", "NTR_SURYA"),
    ("Bandar Road", "NTR_BANDR"),
    ("Krishnalanka", "NTR_KRISH"),
    ("Gunadala", "NTR_GUNAD"),
    ("Bhavanipuram", "NTR_BHAVN"),
    ("Gandhinagar", "NTR_GANDH"),
    ("Governorpet", "NTR_GOV"),
    ("Machavaram", "NTR_MACH"),
    ("Kothapeta", "NTR_KOTHA"),
    ("Vijayawada Rural", "NTR_RURAL"),
    ("Auto Nagar", "NTR_AUTO"),
]

KRISHNA_STATIONS = [
    ("Machilipatnam Town", "KRI_MCH_TOWN"),
    ("Machilipatnam Rural", "KRI_MCH_RUR"),
    ("Gudivada Town", "KRI_GUD_TOWN"),
    ("Gudivada Rural", "KRI_GUD_RUR"),
    ("Nuzvid", "KRI_NUZVID"),
    ("Nandigama", "KRI_NANDI"),
    ("Jaggaiahpet", "KRI_JAGGA"),
    ("Vuyyuru", "KRI_VUYUR"),
    ("Kaikaluru", "KRI_KAIKA"),
    ("Movva", "KRI_MOVVA"),
    ("Pamarru", "KRI_PAMAR"),
    ("Pedana", "KRI_PEDAN"),
    ("Bantumilli", "KRI_BANTU"),
    ("Challapalli", "KRI_CHALL"),
    ("Mudinepalli", "KRI_MUDIN"),
    ("Avanigadda", "KRI_AVANI"),
    ("Kankipadu", "KRI_KANKI"),
    ("Penamaluru", "KRI_PENAM"),
    ("Thotlavalluru", "KRI_THOTL"),
    ("Veerullapadu", "KRI_VEERU"),
    ("Gannavaram", "KRI_GANNA"),
    ("Unguturu", "KRI_UNGUT"),
    ("Vatsavai", "KRI_VATSA"),
    ("Koduru", "KRI_KODUR"),
    ("Mopidevi", "KRI_MOPID"),
    ("Nagayalanka", "KRI_NAGAY"),
    ("Repalle", "KRI_REPAL"),
    ("Bapatla Rural", "KRI_BAP_R"),
    ("Cherukupalle", "KRI_CHERU"),
    ("Martur", "KRI_MARTU"),
    ("Parchur", "KRI_PARCH"),
    ("Chirala Rural", "KRI_CHI_R"),
    ("Ongole Border Outpost", "KRI_OBOP"),
    ("Addanki Outpost", "KRI_ADD_O"),
    ("Kollipara", "KRI_KOLLI"),
    ("Tsunduru", "KRI_TSUND"),
    ("Kuchipudi", "KRI_KUCHI"),
    ("Mandavalli", "KRI_MANDA"),
    ("Gudlavalleru", "KRI_GUDLA"),
    ("Pedaparupudi", "KRI_PEDAP"),
    ("Vuyyuru Rural-II", "KRI_VUY2"),
    ("Krishna Rural HQ", "KRI_RHQ"),
]

GUNTUR_STATIONS = [
    ("Guntur Urban", "GNT_URBAN"),
    ("Arundelpet", "GNT_ARUND"),
    ("Brodipet", "GNT_BRODI"),
    ("Lalapet", "GNT_LALAP"),
    ("Patnam Bazar", "GNT_PATNM"),
    ("Nallacheruvu", "GNT_NALLA"),
    ("Pedakakani", "GNT_PEDAK"),
    ("Tadepalli", "GNT_TADEP"),
    ("Tenali Town", "GNT_TEN_T"),
    ("Tenali Rural", "GNT_TEN_R"),
    ("Bapatla Town", "GNT_BAP_T"),
    ("Chirala Town", "GNT_CHI_T"),
    ("Narasaraopet Town", "GNT_NRT_T"),
    ("Narasaraopet Rural", "GNT_NRT_R"),
    ("Sattenapalli", "GNT_SATTN"),
    ("Piduguralla", "GNT_PIDUG"),
    ("Macherla", "GNT_MACHE"),
    ("Gurazala", "GNT_GURAZ"),
    ("Dachepalli", "GNT_DACHE"),
    ("Vinukonda", "GNT_VINUK"),
    ("Repalle Town", "GNT_REPT"),
    ("Ponnur", "GNT_PONNR"),
    ("Kakumanu", "GNT_KAKUM"),
    ("Kollipara Guntur", "GNT_KOLLI"),
    ("Chebrolu", "GNT_CHEBR"),
    ("Prathipadu", "GNT_PRATH"),
    ("Vatticherukuru", "GNT_VATTI"),
    ("Nizampatnam", "GNT_NIZAM"),
    ("Bapatla Harbour", "GNT_BAPH"),
    ("Amaravathi Outpost", "GNT_AMARV"),
    ("Thullur", "GNT_THULL"),
    ("Mangalagiri", "GNT_MANGA"),
    ("Tadikonda", "GNT_TADIK"),
    ("Phirangipuram", "GNT_PHIRA"),
    ("Rentachintala", "GNT_RENTA"),
    ("Durgi", "GNT_DURGI"),
    ("Karempudi", "GNT_KAREM"),
    ("Guntur Rural HQ", "GNT_RHQ"),
]

# Remaining districts: named placeholders assigned per district (appolice.gov.in expansion pending)
def _placeholder_stations(district_code: str, district_name: str, count: int) -> list[tuple[str, str]]:
    return [
        (f"{district_name} PS {i:03d}", f"{district_code}_PS{i:03d}")
        for i in range(1, count + 1)
    ]


DISTRICT_CATALOG: list[tuple[str, str, list[tuple[str, str]]]] = [
    ("NTR", "NTR", NTR_STATIONS),
    ("KRI", "Krishna", KRISHNA_STATIONS),
    ("GNT", "Guntur", GUNTUR_STATIONS),
    ("VSP", "Visakhapatnam", _placeholder_stations("VSP", "Visakhapatnam", 45)),
    ("EG", "East Godavari", _placeholder_stations("EG", "East Godavari", 35)),
    ("WG", "West Godavari", _placeholder_stations("WG", "West Godavari", 32)),
    ("KUR", "Kurnool", _placeholder_stations("KUR", "Kurnool", 28)),
    ("ANP", "Anantapur", _placeholder_stations("ANP", "Anantapur", 26)),
    ("CTR", "Chittoor", _placeholder_stations("CTR", "Chittoor", 17)),
]


def total_station_count() -> int:
    return sum(len(stations) for _, _, stations in DISTRICT_CATALOG)
