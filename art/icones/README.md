# Pictos propres à Petits Lecteurs

Sources à plat des pictos dessinés pour cette app (les autres viennent de Petits Malins). La mise en relief se fait avec
les outils du dépôt educative-app (`art/icones/calques.mjs` puis `gonfle.py`), taille 256 :

```
node <educative-app>/art/icones/calques.mjs /tmp/calques art/icones/pictos/*.svg
python3 <educative-app>/art/icones/gonfle.py /tmp/calques src/socle/ui/icons/relief 256
```
