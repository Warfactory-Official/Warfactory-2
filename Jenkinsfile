@Library('wf-ci') _

// Pack source = `checkout scm`; only ModpackAssembler has a location constant here.
def cdRemote = '/srv/pack-inputs/ModpackAssembler.git'
def cdBranch = 'master'
def maContent = '/srv/pack-inputs/ma-content'
def publishers = ['GemRender/main', 'Advanced-Hitbox-Framework/main', 'WfLib/main', 'CombinedAssault/main',
    'MineAssault/master', 'WFMedical/neoforge-1.21.1', 'Warfctory-Modern-Core/1.21.1', 'WarForge-Remaintained/multi-version',
    'Ultimate-Weight/master', 'Boxy/1.21.1', 'voxy/multiversion', 'ModpackAssembler/master']

properties([
    buildDiscarder(logRotator(numToKeepStr: '10', artifactNumToKeepStr: '3', daysToKeepStr: '30')),
    disableConcurrentBuilds(abortPrevious: true),
    pipelineTriggers([upstream(upstreamProjects: publishers.join(','), threshold: hudson.model.Result.SUCCESS)]),
    parameters([string(name: 'AWAIT_IGNORE', defaultValue: '', description: 'Comma-separated publisher jobs the await gate skips (explicit override, logged)')]),
])

if (env.CHANGE_ID || env.TAG_NAME) {
    echo 'pack builds branch heads only'
    return
}

stage('Await upstream') {
    def ignored = (params.AWAIT_IGNORE ?: '').split(',').collect { it.trim() }.findAll { it }
    if (ignored) {
        echo "AWAIT_IGNORE: not awaiting ${ignored}"
    }
    wfAwait(publishers - ignored)
}

node {
    timeout(time: 90, unit: 'MINUTES') {
        stage('Checkout') {
            sh 'rm -rf "$WORKSPACE/.m2-ci"'
            dir('Warfactory-2') {
                checkout scm
            }
            dir('ModpackAssembler') {
                checkout([$class: 'GitSCM', branches: [[name: "*/${cdBranch}"]],
                        userRemoteConfigs: [[url: cdRemote]]])
            }
        }
        withEnv(["JDK_21=${env.JAVA_HOME_21}", "MA_CONTENT=${maContent}"]) {
            wfBuild.withJdk('21') {
                def opts = wfBuild.gradleOpts()
                stage('Director') {
                    dir('ModpackAssembler') {
                        sh "sh gradlew :cli:fatJar --no-daemon ${opts}"
                    }
                    dir('Warfactory-2') {
                        sh "tools/build-local-mods.sh --only modpack-assembler ${opts}"
                    }
                }
                stage('Pack') {
                    // Anonymous GitHub API = 60 requests/h per address.
                    withCredentials([usernamePassword(credentialsId: 'github-token', usernameVariable: 'GH_USER', passwordVariable: 'GITHUB_TOKEN')]) {
                        dir('Warfactory-2') {
                            sh '''
set -e
[ "$GITHUB_TOKEN" != unset ] || unset GITHUB_TOKEN
ls "$MA_CONTENT"/*/pack.mcmeta > /dev/null || { echo "MineAssault packs missing in $MA_CONTENT" >&2; exit 1; }
tools/build-internal.sh
'''
                        }
                    }
                }
            }
        }
        stage('Archive') {
            archiveArtifacts artifacts: 'Warfactory-2/build/internal/dist/*,Warfactory-2/build/internal/panel/*', fingerprint: false, onlyIfSuccessful: true
        }
    }
}
