<template>
<svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-1108.39,-623.731)">
        <g id="Bürger" transform="matrix(32,0,0,2,1108.39,623.731)">
            <g transform="matrix(0.767734,0,0,0.767734,1.85813,31.3248)">
                <g transform="matrix(0.0419869,0,0,0.671791,-47.8641,-52.596)">
                    <circle cx="1330.51" cy="199.367" r="56.633" style="fill:none;stroke-width:16.16px;"/>
                </g>
                <g transform="matrix(0.03125,0,0,0.652713,-34.4268,-36.4625)">
                    <path d="M1199.54,375.382C1199.54,299.981 1270.39,238.765 1357.66,238.765C1444.93,238.765 1515.78,299.981 1515.78,375.382" style="fill:none;stroke-width:18.67px;"/>
                </g>
                <g transform="matrix(0.032838,0,0,0.525409,-29.6889,-11.6199)">
                    <circle cx="1330.51" cy="199.367" r="56.633" style="fill:none;stroke-width:20.66px;"/>
                </g>
                <g transform="matrix(0.0244407,0,0,0.510488,-19.1795,0.998198)">
                    <path d="M1248.98,276.188C1277.32,252.996 1315.58,238.765 1357.66,238.765C1444.93,238.765 1515.78,299.981 1515.78,375.382" style="fill:none;stroke-width:23.87px;"/>
                </g>
                <g transform="matrix(0.032838,0,0,0.525409,-41.6939,-11.6199)">
                    <circle cx="1330.51" cy="199.367" r="56.633" style="fill:none;stroke-width:20.66px;"/>
                </g>
                <g transform="matrix(0.0244407,0,0,0.510488,-31.1846,0.998198)">
                    <path d="M1199.54,375.382C1199.54,299.981 1270.39,238.765 1357.66,238.765C1400.74,238.765 1439.82,253.682 1468.35,277.86" style="fill:none;stroke-width:23.87px;"/>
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