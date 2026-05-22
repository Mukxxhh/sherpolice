"""Extended IPC / BNS seed rows — verify against Bare Act before production."""

from __future__ import annotations

# (law_type, section_number, section_name, description, severity, bns_eq, ipc_eq)
LawSeedRow = tuple[str, str, str, str, int, str | None, str | None]

LAW_SECTIONS_EXTENDED: list[LawSeedRow] = [
    # --- IPC (legacy reference) ---
    ("IPC", "302", "Murder", "Punishment for murder.", 100, "103", None),
    ("IPC", "304", "Culpable homicide", "Culpable homicide not amounting to murder.", 85, "105", None),
    ("IPC", "307", "Attempt to murder", "Attempt to murder.", 90, "109", None),
    ("IPC", "323", "Voluntarily causing hurt", "Punishment for voluntarily causing hurt.", 25, "115", None),
    ("IPC", "324", "Hurt by dangerous weapon", "Voluntarily causing hurt by dangerous weapons.", 40, "118", None),
    ("IPC", "354", "Assault on woman", "Assault or criminal force to woman with intent to outrage modesty.", 70, "74", None),
    ("IPC", "363", "Kidnapping", "Punishment for kidnapping.", 75, "137", None),
    ("IPC", "376", "Rape", "Punishment for rape.", 95, "63", None),
    ("IPC", "376D", "Gang rape", "Gang rape.", 98, "70", None),
    ("IPC", "379", "Theft", "Theft.", 30, "303", None),
    ("IPC", "384", "Extortion", "Punishment for extortion.", 45, "308", None),
    ("IPC", "392", "Robbery", "Punishment for robbery.", 70, "309", None),
    ("IPC", "395", "Dacoity", "Punishment for dacoity.", 85, "310", None),
    ("IPC", "406", "Criminal breach of trust", "Punishment for criminal breach of trust.", 40, "316", None),
    ("IPC", "420", "Cheating", "Cheating and dishonestly inducing delivery of property.", 40, "318", None),
    ("IPC", "427", "Mischief", "Mischief causing damage.", 20, "324", None),
    ("IPC", "447", "Criminal trespass", "Punishment for criminal trespass.", 15, "329", None),
    ("IPC", "448", "House trespass", "House-trespass.", 25, "330", None),
    ("IPC", "454", "House breaking", "Lurking house-trespass or house-breaking.", 45, "331", None),
    ("IPC", "498A", "Cruelty by husband", "Cruelty by husband or relatives of husband.", 50, "85", None),
    ("IPC", "506", "Criminal intimidation", "Punishment for criminal intimidation.", 35, "351", None),
    ("IPC", "509", "Word/gesture to woman", "Word, gesture or act intended to insult modesty of a woman.", 30, "79", None),
    # IT Act — 66A struck down; kept inactive for historical lookup only
    ("IT_ACT", "66A", "Offensive messages (repealed)", "Struck down — do not charge. Historical reference only.", 0, None, None),
    ("IT_ACT", "66C", "Identity theft", "Identity theft (IT Act).", 55, None, None),
    ("IT_ACT", "66D", "Cheating by personation", "Cheating by personation using computer resource.", 50, None, None),
    ("IT_ACT", "66E", "Violation of privacy", "Publishing images of private area.", 45, None, None),
    ("IT_ACT", "67", "Publishing obscene material", "Publishing or transmitting obscene material.", 40, None, None),
    # NDPS / POCSO cross-refs (abbreviated descriptions)
    ("NDPS", "20", "Small quantity possession", "Punishment for possession of small quantity.", 60, None, None),
    ("NDPS", "21", "Commercial quantity", "Punishment for commercial quantity.", 90, None, None),
    ("POCSO", "4", "Penetrative assault", "Penetrative sexual assault on child.", 98, None, None),
    ("POCSO", "6", "Aggravated penetrative assault", "Aggravated penetrative sexual assault.", 100, None, None),
    # --- BNS (2024) ---
    ("BNS", "63", "Rape", "Rape (BNS, from 2024-07-01).", 95, None, "376"),
    ("BNS", "70", "Gang rape", "Gang rape (BNS).", 98, None, "376D"),
    ("BNS", "74", "Outrage modesty", "Assault or use of criminal force to woman.", 70, None, "354"),
    ("BNS", "79", "Insult modesty", "Word, gesture or act insulting modesty of woman.", 30, None, "509"),
    ("BNS", "85", "Cruelty", "Cruelty by husband or relatives.", 50, None, "498A"),
    ("BNS", "103", "Murder", "Murder.", 100, None, "302"),
    ("BNS", "105", "Culpable homicide", "Culpable homicide not amounting to murder.", 85, None, "304"),
    ("BNS", "109", "Attempt to murder", "Attempt to murder.", 90, None, "307"),
    ("BNS", "111", "Organised crime", "Organised crime.", 95, None, None),
    ("BNS", "113", "Terrorist act", "Terrorist act.", 100, None, None),
    ("BNS", "115", "Hurt", "Voluntarily causing hurt.", 25, None, "323"),
    ("BNS", "118", "Hurt by weapon", "Voluntarily causing hurt by dangerous weapons.", 40, None, "324"),
    ("BNS", "137", "Kidnapping", "Kidnapping.", 75, None, "363"),
    ("BNS", "303", "Theft", "Theft.", 30, None, "379"),
    ("BNS", "308", "Extortion", "Extortion.", 45, None, "384"),
    ("BNS", "309", "Robbery", "Robbery.", 70, None, "392"),
    ("BNS", "310", "Dacoity", "Dacoity.", 85, None, "395"),
    ("BNS", "316", "Criminal breach of trust", "Criminal breach of trust.", 40, None, "406"),
    ("BNS", "318", "Cheating", "Cheating.", 40, None, "420"),
    ("BNS", "324", "Mischief", "Mischief.", 20, None, "427"),
    ("BNS", "329", "Criminal trespass", "Criminal trespass.", 15, None, "447"),
    ("BNS", "330", "House trespass", "House-trespass.", 25, None, "448"),
    ("BNS", "331", "House breaking", "House-breaking.", 45, None, "454"),
    ("BNS", "351", "Criminal intimidation", "Criminal intimidation.", 35, None, "506"),
]
