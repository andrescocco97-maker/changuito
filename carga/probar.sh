mkdir -p salida; adb install carga/changuito-carga.apk
va(){ adb shell "am start -a android.intent.action.VIEW -c android.intent.category.BROWSABLE -d 'changuito://cargar?s=$2&i=$3&cp=1828&g=-58.4,-34.75&n=Banfield&p=Buenos%20Aires&d=6'"; sleep 4; adb exec-out screencap -p > salida/$1_0.png; if [ -z "$YA" ]; then YA=1; adb shell uiautomator dump /sdcard/f.xml >/dev/null; adb pull /sdcard/f.xml salida/f.xml; XY=$(python3 -c "import re;t=open('salida/f.xml').read();m=re.search(r'text=\"Seguir sin esto\"[^>]*bounds=\"\[(\d+),(\d+)\]\[(\d+),(\d+)\]',t,re.I);a=list(map(int,m.groups()));print((a[0]+a[2])//2,(a[1]+a[3])//2)"); adb shell input tap $XY; fi; for t in 1 2 3 4; do sleep 15; adb exec-out screencap -p > salida/$1_$t.png; done; adb shell uiautomator dump /sdcard/u.xml >/dev/null; adb pull /sdcard/u.xml salida/$1.xml; }
adb shell am start -n ar.changuito.carga/.Carga; sleep 6; adb exec-out screencap -p > salida/inicio.png
va carrefour Carrefour '164397x3,171299x1,205750x8,138019x2,291344x1,23672x5,79122x1,204673x2,80477x6,195347x1'
va changomas 'Changom%C3%A1s' '215586x3,214790x1,213272x8,227899x2,233754x1,251112x5,220964x1,143657x2,233795x6,2706x1'
va jumbo Jumbo '407198x3,3128x1,1363868x8,400654x2,60497x1,3086110x5,339738x1,45634x2,2961x6,2221x1'
adb logcat -d | grep -i "changuito\|AndroidRuntime" > salida/log.txt || true
