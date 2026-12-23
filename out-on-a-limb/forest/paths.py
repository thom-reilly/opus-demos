# Where things are. FILM is a copy of https://github.com/Zambrini/squirrel-view-opus-5-6 whose build/tex and build/geo exist (see README.md).
import os
HERE = os.path.dirname(os.path.abspath(__file__))
FILM = os.path.abspath(os.environ.get('FILM', os.path.join(HERE, 'squirrel-view-opus-5-6')))
WORK = os.path.abspath(os.environ.get('WORK', os.path.join(HERE, 'work')))        # files in between, safe to delete
PAGE = os.path.abspath(os.environ.get('PAGE', os.path.join(HERE, '..', 'page')))
for d in (WORK, *(os.path.join(PAGE, k) for k in ('data', 'img', 'snd'))): os.makedirs(d, exist_ok=True)
