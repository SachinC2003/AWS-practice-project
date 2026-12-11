@Library("shared") _
pipeline {
    // This agent is also the Docker host where the Compose stack is deployed.
    agent {
        label 'worker-node'
    }

    options {
        // Builds deploy the same Compose project, so do not let them overlap.
        disableConcurrentBuilds()
    }

    environment {
        ENV_FILE = '/home/ubuntu/secrets/orbit.env'
        IMAGE_TAG = "${BUILD_NUMBER}"
    }

    stages {
        stage('Hello') {
            steps {
                script {
                    hello()
                }
            }
        }
        stage('Checkout') {
            steps {
                echo 'Checking out source code....'
                git branch: 'main',
                    url: 'https://github.com/SachinC2003/AWS-practice-project.git'
            }
        }

        stage('Validate') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerHubCred',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_TOKEN'
                )]) {
                    sh '''
                        docker compose --env-file "$ENV_FILE" config --quiet
                    '''
                }
            }
        }

        stage('Build') {
            steps {
                echo 'Building Docker images...'
                withCredentials([usernamePassword(
                    credentialsId: 'dockerHubCred',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_TOKEN'
                )]) {
                    sh '''
                        docker compose --env-file "$ENV_FILE" build
                    '''
                }
            }
        }

        stage('Push') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerHubCred',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_TOKEN'
                )]) {
                    sh '''
                        set -eu
                        trap 'docker logout >/dev/null 2>&1 || true' EXIT
                        printf '%s' "$DOCKER_TOKEN" | docker login \
                            --username "$DOCKER_USER" --password-stdin
                        docker compose --env-file "$ENV_FILE" push
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                echo 'Pulling and deploying the tagged images on this Jenkins agent...'
                withCredentials([usernamePassword(
                    credentialsId: 'dockerHubCred',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_TOKEN'
                )]) {
                    sh '''
                        set -eu
                        trap 'docker logout >/dev/null 2>&1 || true' EXIT
                        printf '%s' "$DOCKER_TOKEN" | docker login \
                            --username "$DOCKER_USER" --password-stdin
                        docker compose --env-file "$ENV_FILE" pull
                        docker compose --env-file "$ENV_FILE" up -d --remove-orphans
                        docker compose --env-file "$ENV_FILE" ps
                    '''
                }
            }
        }
    }

    post {
        success {
            echo 'CI/CD pipeline completed successfully!'
        }
        failure {
            echo 'Pipeline failed. Check the stage logs.'
        }
    }
}
