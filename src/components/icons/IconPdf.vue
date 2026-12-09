<template>
<svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-1884.37,-2740.34)">
        <g id="PDF" transform="matrix(32,0,0,2,1884.37,2740.34)">
            <g transform="matrix(1.0922,0,0,1.10247,-0.644903,-10.1452)">
                <g transform="matrix(0.03125,0,0,0.5,-58.8864,-1370.17)">
                    <rect x="2009.35" y="2925.03" width="333.785" height="164.186" style="fill:none;stroke-width:15.19px;"/>
                </g>
                <g transform="matrix(0.0286119,0,0,0.453529,-54.282,-1236.66)">
                    <g transform="matrix(120.833,0,0,120.833,2335.78,3068.9)">
                    </g>
                    <text :fill="props.color" x="2096.16px" y="3068.9px" style="font-family:'ClanPro-News', 'Clan Pro';font-weight:475;font-size:120.833px;stroke-width:1px;stroke-linecap:butt;stroke-miterlimit:2;">PDF</text>
                </g>
                <g transform="matrix(0.03125,0,0,0.5,-58.8864,-1370.17)">
                    <path d="M2273.07,3089.21L2273.07,3196.62L1932.16,3196.62L1932.16,2878.22L2028.04,2878.49L2027.93,2785.29L2273.07,2785.29L2273.07,2925.03" style="fill:none;stroke-width:15.19px;"/>
                </g>
                <g transform="matrix(0.03125,0,0,0.5,-58.8864,-1370.17)">
                    <path d="M2027.93,2785.29L1932.16,2878.22" style="fill:none;stroke-width:15.19px;"/>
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