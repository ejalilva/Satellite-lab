// Shared by the browser, the presenter and the poll validator.
// Wavelengths are representative examples in nanometers, not device limits.
;(() => {
  const bands = ['Ultraviolet', 'Visible light', 'Near infrared', 'Thermal infrared', 'Microwaves']
  const questions = [
    {
      id:'waveScreen', name:'Phone screen', from:'phone', to:'eye',
      prompt:'Which waves travel from your phone screen to your eyes so you can read this?',
      correct:1, nm:550, wavelength:'Green ≈ 550 nm',
      answer:'The screen mixes red, green and blue light. Your eyes pick up all three. Now think about how you sent your answer.'
    },
    {
      id:'waveWifi', name:'Wi-Fi', from:'phone', to:'router',
      prompt:'Same phone. Which waves carry your vote to the Wi-Fi router?',
      correct:4, nm:125000000, wavelength:'2.4 GHz Wi-Fi ≈ 12.5 cm',
      answer:'Wi-Fi uses microwaves, a kind of radio wave. Your Bluetooth earbuds use the same 2.4 GHz band as some Wi-Fi networks.'
    },
    {
      id:'waveRemote', name:'TV remote', from:'remote', to:'tv',
      prompt:'You point an old TV remote at the TV and press mute. Which waves carry the command?',
      correct:2, nm:940, wavelength:'About 940 nm',
      answer:'The remote flashes a code just beyond the red your eyes can see. Some phone cameras can pick up the flashes.'
    },
    {
      id:'waveBody', name:'Body heat', from:'person', to:'camera',
      prompt:'The lights go out. Which waves from your skin could a rescue crew use to find you?',
      correct:3, nm:9500, wavelength:'Peak near 9.5 µm',
      answer:'A thermal camera detects the infrared light your skin gives off. It peaks at a wavelength about ten times as long as a TV remote’s.'
    },
    {
      id:'waveCell', name:'5G call', from:'phone', to:'tower',
      prompt:'Wi-Fi is off. Which waves carry your 5G call from your phone to a cell tower?',
      correct:4, nm:79000000, wavelength:'A 3.8 GHz signal ≈ 7.9 cm',
      answer:'Your phone can switch bands. This 5G signal uses shorter microwaves than 2.4 GHz Wi-Fi, but both are radio waves.'
    },
    {
      id:'waveOven', name:'Reheating food', from:'oven', to:'bowl',
      prompt:'Your leftovers spin behind a mesh door. Which waves heat the food?',
      correct:4, nm:122000000, wavelength:'About 12.2 cm',
      answer:'A microwave oven uses almost the same wavelength as 2.4 GHz Wi-Fi. The oven puts much more power into a small space.'
    },
    {
      id:'waveSun', name:'Sunburn', from:'sun', to:'person',
      prompt:'You get a sunburn on a cool afternoon. Which waves from the Sun caused it?',
      correct:0, nm:310, wavelength:'One UVB example ≈ 310 nm',
      answer:'Ultraviolet light can damage your skin even when you feel cool. The heat you feel is a poor clue to how much UV is reaching you.'
    },
    {
      id:'waveSmap', name:'Soil moisture', from:'soil', to:'satellite',
      prompt:'Which waves from the ground tell NASA’s SMAP satellite how wet the soil is?',
      correct:4, nm:210000000, wavelength:'About 21 cm',
      answer:'Soil gives off faint microwaves. Wet soil usually gives off less than dry soil at the same temperature. SMAP measures that difference from space.'
    }
  ]
  if (typeof module !== 'undefined') module.exports = {bands, questions}
  else window.labSpectrumData = {bands, questions}
})()
