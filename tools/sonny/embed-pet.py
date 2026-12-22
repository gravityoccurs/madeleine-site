"""Copies pet/engine.js into worker.js, so the server and the app always play by the same rules."""
import pathlib
here=pathlib.Path(__file__).parent; w=here/'worker.js'
src=(here/'../../pet/engine.js').read_text().split("\nif (typeof window")[0]
A,B='// <pet-engine>\n','// </pet-engine>\n'; s=w.read_text()
i,j=s.index(A)+len(A),s.index(B); w.write_text(s[:i]+src+'\n'+s[j:]); print('embedded',len(src),'characters')
