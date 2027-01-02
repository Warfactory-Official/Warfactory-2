const $TutorialSteps = Java.loadClass('net.minecraft.client.tutorial.TutorialSteps')

ClientEvents.loggedIn(event => Client.getTutorial().setStep($TutorialSteps.NONE))
