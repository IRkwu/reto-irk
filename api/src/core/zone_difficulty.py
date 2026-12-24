from typing import Literal, get_args

ZoneDifficulty = Literal["Recommended", "Easiest", "Easy", "Medium", "Hard", "Very Hard"]
ZONE_DIFFICULTIES = get_args(ZoneDifficulty)
