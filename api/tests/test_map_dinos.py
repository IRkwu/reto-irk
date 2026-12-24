import unittest

from src.models import DinoMap
from tests.challenge_case import ChallengeCase


class MapDinoTests(ChallengeCase):
    def names(self):
        return [dino["name"] for dino in self.call("GET", "/dinos?id_map=1")]

    def test_removed_dino_stays_disabled_and_can_come_back(self):
        self.call("DELETE", "/maps/1/dinos/1", code=204)
        self.assertEqual(self.names(), ["Dino2", "Dino3"])
        with self.sessions() as db:
            link = db.query(DinoMap).filter_by(map_id=1, dino_id=1).one()
            self.assertFalse(link.is_active)
        self.call("DELETE", "/maps/1/dinos/1", code=404)
        self.call("POST", "/maps/1/dinos/1", code=201)
        self.assertEqual(self.names(), ["Dino1", "Dino2", "Dino3"])


if __name__ == "__main__":
    unittest.main()
