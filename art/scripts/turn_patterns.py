"""Landmarks in the turnaround drawings. Horizontal offsets are measured from the spine."""
from dataclasses import dataclass

@dataclass(frozen=True)
class Pattern:
    # centre of front and rear, crown, sole, stature in mm
    front:int
    rear:int
    top:int
    sole:int
    stature:int
    # eye centre line, half-spacing, half-width and half-height, nose and chin
    eyes:tuple
    # skull half width, jaw, temple, skin, hair
    skull:tuple
    # shoulder height and half-span, waist height and radius, hem height and radius
    dress:tuple
    # sleeve and forearm radii, cuff height, leg centres and boot cuff height
    joints:tuple

patterns={
    "player":Pattern(112,112,99,640,1610,(222,21,14,12,245,279),
        (53,.72,157,"e9ac7b","152342"),(319,54,414,43,501,61),(20,15,370,24,553)),
    "innkeeper":Pattern(290,1050,143,677,1545,(224,25,14,10,237,301),
        (74,.87,176,"e6a272","542314"),(335,90,429,85,500,89),(30,24,390,36,582)),
    "miller":Pattern(291,1053,138,677,1590,(248,23,14,12,270,305),
        (54,.69,198,"f5c392","e8b754"),(348,50,439,41,557,81),(19,12,377,29,588)),
    "fisher":Pattern(231,883,156,682,1610,(267,25,15,12,286,324),
        (57,.78,220,"bd6745","211427"),(366,62,454,59,533,71),(25,17,412,32,591)),
    "merchant":Pattern(292,1052,139,677,1650,(248,25,16,11,270,304),
        (53,.73,205,"cb7950","2d1729"),(351,47,439,41,546,74),(17,12,384,28,587)),
    "baker":Pattern(231,882,159,682,1580,(271,24,16,12,291,325),
        (55,.76,220,"eda87d","8a2a15"),(364,53,445,47,555,87),(21,12,398,30,592)),
    "smith":Pattern(230,882,158,682,1660,(267,25,16,11,289,323),
        (55,.75,225,"d68b59","e26a32"),(363,56,452,51,535,78),(23,15,394,30,592)),
    "herbalist":Pattern(291,1051,157,677,1545,(248,23,15,12,270,305),
        (52,.68,194,"ac573d","301738"),(351,49,439,41,557,81),(19,12,382,30,589)),
    "librarian":Pattern(291,1053,165,677,1476,(247,23,13,10,277,311),
        (52,.60,200,"e3ab86","d8d4c8"),(332,50,438,47,556,71),(19,13,434,31,590)),
    "mayor":Pattern(215,883,131,666,1390,(216,25,13,9,230,273),
        (71,.88,162,"edb385","e9dcc8"),(314,90,420,84,537,96),(29,20,371,37,567)),
    "tinker":Pattern(320,1023,108,675,1410,(219,23,15,12,238,277),
        (58,.74,169,"f1b887","ba441a"),(320,59,424,53,507,69),(25,17,380,30,576)),
    "captain":Pattern(292,1048,87,671,1705,(207,25,16,10,230,284),
        (61,.78,159,"d48b63","c8c5c1"),(307,79,418,73,506,80),(29,23,351,36,570)),
    "lord_vane":Pattern(230,915,82,682,1750,(206,23,15,10,230,287),
        (55,.56,151,"f2c8af","100e22"),(320,65,426,51,563,79),(24,18,379,34,585)),
    "orchard_keeper":Pattern(288,1053,118,666,1490,(217,24,16,12,238,275),
        (56,.75,164,"de8c61","be401e"),(319,49,420,43,514,77),(19,12,355,29,566)),
}
