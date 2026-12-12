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
                script {
                    clone(url: "https://github.com/SachinC2003/AWS-practice-project.git", branch: "main")
                }
            }
        }

        stage('Validate') {
            steps {
                withCredentials([usernamePassword(
                    credentialsId: 'dockerHubCred',
                    usernameVariable: 'DOCKER_USER',
                    passwordVariable: 'DOCKER_TOKEN'
                )]) {
                    validation(envFile: ENV_FILE)
                }
            }
        }

        stage('Build') {
            steps {
                script {
                    docker_build(
                        dockerHubCred: 'dockerHubCred',
                        envFile: ENV_FILE,
                        imageTag: IMAGE_TAG
                    )
                }
            }
        }

        stage('Push') {
            steps {
                script {
                    docker_push(
                        dockerHubCred: 'dockerHubCred',
                        envFile: ENV_FILE,
                        imageTag: IMAGE_TAG
                    )
                }
            }
        }

        stage('Deploy') {
            steps {
                script {
                    deploy(
                        dockerHubCred: 'dockerHubCred',
                        envFile: ENV_FILE,
                        imageTag: IMAGE_TAG
                    )
                }
            }
        }
    }

    post {
        success {
            echo 'CI/CD pipeline completed successfully...!'
        }
        failure {
            echo 'Pipeline failed. Check the stage logs.'
        }
    }
}
