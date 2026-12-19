// Shared by the board and the poll server. Positions run from 0 (long) to
// 1000 (short). The bands are expanded for touch, not a wavelength scale.
;(() => {
  const bands=['Radio','Microwaves','Infrared','Visible','Ultraviolet','X-rays','Gamma rays']
  const bandAt=position=>Math.min(bands.length-1,Math.floor(position*bands.length/1000))
  const questions=[
    {
      id:'waveCell', name:'Cell phone', icon:'phone', position:265,
      prompt:'Wi-Fi is off. Which waves carry a 3.8 GHz 5G call to the tower?',
      wavelength:'3.8 GHz · about 7.9 cm',
      answer:'Phones use several bands. This 5G signal uses microwaves, the short radio waves also used by Wi-Fi.'
    },
    {
      id:'waveRemote', name:'TV remote', icon:'remote', position:406,
      prompt:'What carries the mute command when you point a traditional remote at a TV?',
      wavelength:'About 940 nm',
      answer:'The remote flashes a code in near infrared, just beyond the red you can see. Some phone cameras can pick up the flashes.'
    },
    {
      id:'waveOven', name:'Oven', icon:'oven', position:239,
      prompt:'Your leftovers spin behind a mesh door. Which waves heat the food?',
      wavelength:'About 12.2 cm',
      answer:'A microwave oven uses almost the same wavelength as 2.4 GHz Wi-Fi. The oven puts much more power into a small space.'
    },
    {
      id:'waveScreen', name:'Screen', icon:'screen', position:500,
      prompt:'Which waves let your eyes read the words on your phone?',
      wavelength:'Green · about 550 nm',
      answer:'A screen mixes red, green and blue light. The same phone uses much longer waves to send a message.'
    },
    {
      id:'waveWifi', name:'Wi-Fi', icon:'wifi', position:221,
      prompt:'Which waves carry your vote to a Wi-Fi router?',
      wavelength:'2.4 GHz · about 12.5 cm',
      answer:'Wi-Fi uses microwaves. Bluetooth earbuds share the 2.4 GHz band with some Wi-Fi networks.'
    },
    {
      id:'waveBody', name:'Body heat', icon:'body', position:343,
      prompt:'In a pitch-dark room, which waves from your skin can a rescue camera detect?',
      wavelength:'Peak near 9.5 µm',
      answer:'A thermal camera picks up infrared light from your skin. Its peak wavelength is about ten times as long as a TV remote’s signal.'
    },
    {
      id:'waveRadio', name:'FM station', icon:'radio', position:85,
      prompt:'Which waves carry music from an FM station to a car antenna?',
      wavelength:'100 MHz · about 3 m',
      answer:'These radio waves are longer than the microwaves your phone uses. A receiver turns the signal into sound you can hear.'
    },
    {
      id:'waveSun', name:'Sunburn', icon:'sun', position:608,
      prompt:'Which waves can give you a sunburn even on a cool day?',
      wavelength:'UVB example · 310 nm',
      answer:'Ultraviolet light can damage skin even when you feel cool. The warmth you feel is a poor clue to the amount of UV.'
    },
    {
      id:'waveBone', name:'Wrist image', icon:'xray', position:788,
      prompt:'Which waves make a picture of a broken wrist on a detector behind your hand?',
      wavelength:'Example · 0.03 nm',
      answer:'Bone absorbs more X-rays than the tissue around it. That difference makes the bones stand out in the picture.'
    },
    {
      id:'waveBurst', name:'Space burst', icon:'gamma', position:923,
      prompt:'Two neutron stars collide. Which waves carry the most energetic flash of light?',
      wavelength:'Example · 0.001 nm',
      answer:'A collision can release a short burst of gamma rays. Each photon in this example carries more energy than a medical X-ray photon.'
    },
    {
      id:'waveSmap', name:'Soil moisture', icon:'satellite', position:172,
      prompt:'Which waves from the ground tell NASA’s SMAP satellite how wet the soil is?',
      wavelength:'About 21 cm',
      answer:'Soil gives off faint microwaves. Wet soil usually gives off less than dry soil at the same temperature. SMAP measures this signal from space.'
    }
  ]
  for(const q of questions)q.correct=bandAt(q.position)
  const data={bands,questions,bandAt}
  if(typeof module!=='undefined')module.exports=data
  else window.labSpectrumData=data
})()
