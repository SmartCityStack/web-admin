<template>
<svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-592.407,-1081.58)">
        <g id="Junge" transform="matrix(32,0,0,2,592.407,1081.58)">
            <g transform="matrix(1,0,0,1,0,10.5859)">
                <g transform="matrix(0.0464291,0,0,0.742865,-3.86396,-867.865)">
                    <path d="M292.176,1389.17C292.176,1389.17 284.908,1396.59 276.887,1404.78C265.31,1416.6 246.382,1416.91 234.422,1405.48C225.69,1397.13 217.629,1389.43 217.629,1389.43L292.176,1389.17Z" style="fill:none;stroke-width:5.61px;"/>
                </g>
                <g transform="matrix(0.0372375,0,0,0.595799,-2.06108,-694.684)">
                    <path d="M270.187,1235.58C340.147,1235.58 398.619,1285.15 412.362,1351.06C413.365,1350.94 414.385,1350.88 415.418,1350.88C429.972,1350.88 441.788,1362.7 441.788,1377.25C441.788,1391.81 429.972,1403.62 415.418,1403.62C414.821,1403.62 414.229,1403.6 413.643,1403.56C402.709,1472.92 342.602,1526.04 270.187,1526.04C197.772,1526.04 137.665,1472.92 126.732,1403.56C126.145,1403.6 125.553,1403.62 124.956,1403.62C110.402,1403.62 98.586,1391.81 98.586,1377.25C98.586,1362.7 110.402,1350.88 124.956,1350.88C125.99,1350.88 127.009,1350.94 128.012,1351.06C132.819,1328.01 143.097,1306.95 157.424,1289.32" style="fill:none;stroke-width:6.99px;"/>
                </g>
                <g transform="matrix(0.0414301,0,0,0.662882,-2.62278,-757.974)">
                    <circle cx="202.926" cy="1326.32" r="16.521" :fill="props.color"/>
                </g>
                <g transform="matrix(0.0414301,0,0,0.662882,1.80827,-757.974)">
                    <circle cx="202.926" cy="1326.32" r="16.521" :fill="props.color"/>
                </g>
                <g transform="matrix(0.03125,0,0,0.5,-18.5127,-540.792)">
                    <path d="M995,1247.31C995,1247.31 705.653,1397.69 685.48,1123.15C684.804,1113.96 711.861,1173.52 848.407,1164.53" style="fill:none;stroke-width:8.33px;"/>
                </g>
            </g>
        </g>
    </g>
</svg>

</template>
<script setup>
	const props = defineProps({
		color:{
			default: '#000'
		},
        size: {
            default: 45
        }
	})
</script>