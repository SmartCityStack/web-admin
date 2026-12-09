<template>
        <svg :stroke="props.color" :width="props.size" :height="props.size" viewBox="0 0 512 512" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" xml:space="preserve" xmlns:serif="http://www.serif.com/" style="fill-rule:evenodd;clip-rule:evenodd;stroke-linecap:round;stroke-linejoin:round;stroke-miterlimit:1.5;">
    <g transform="matrix(1,0,0,1,-870.031,-3312.76)">
        <g id="Luftfeuchtigkeit" transform="matrix(32,0,0,2,870.031,3312.76)">
            <g transform="matrix(0.03125,0,0,0.5,-27.1885,-1656.38)">
                <path d="M1088.39,3565.66C1100.47,3579.56 1107.79,3597.71 1107.79,3617.56C1107.79,3661.26 1072.31,3696.74 1028.61,3696.74C984.911,3696.74 949.433,3661.26 949.433,3617.56C949.433,3606.9 951.543,3596.73 955.368,3587.45C958.498,3579.85 962.775,3572.85 967.983,3566.65L1028.61,3466.71L1088.39,3565.66Z" style="fill:none;stroke:rgb(23,120,121);stroke-width:12.5px;"/>
            </g>
            <g transform="matrix(0.017794,0,0,0.284703,-13.3474,-878.125)">
                <path d="M1028.61,3696.74C984.911,3696.74 949.433,3661.26 949.433,3617.56C949.433,3606.9 951.543,3596.73 955.368,3587.45" style="fill:none;stroke:rgb(23,120,121);stroke-width:21.95px;"/>
            </g>
            <g transform="matrix(0.0493249,0,0,0.789198,-42.2889,-2702.13)">
                <path d="M976.557,3552.52L1028.61,3466.71L1088.39,3565.66C1100.47,3579.56 1107.79,3597.71 1107.79,3617.56C1107.79,3661.26 1072.31,3696.74 1028.61,3696.74C1003.53,3696.74 981.164,3685.05 966.652,3666.84" style="fill:none;stroke:rgb(23,120,121);stroke-width:7.92px;"/>
            </g>
        </g>
    </g>
</svg>

</template>
<script setup>
	const props = defineProps({
		color:{
			default: 'red'
			// default: '#000'
		},
        size: {
            default: 45
        }
	})
</script>