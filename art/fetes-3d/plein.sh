for n in ${@:-mer montagne nuages}; do python3 decor.py $n --spp=20; python3 decor.py $n --devant --spp=16; python3 pose_decor.py $n; echo FINI $n; done
