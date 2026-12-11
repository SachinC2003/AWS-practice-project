
pipeline {
    agent {
        label 'worker-node'
    }

    stages {

        stage('Code Checkout') {
            steps {
                echo 'Checking out code... ---'

                sh 'mkdir -p /home/ubuntu/project/AWS-practice-project'

                dir('/home/ubuntu/project/AWS-practice-project') {
                    deleteDir()

                    git url: 'https://github.com/SachinC2003/AWS-practice-project.git',
                        branch: 'main'
                }
            }
        }

        stage('Build') {
            steps {
                echo 'Building Docker images...  --'

                dir('/home/ubuntu/project/AWS-practice-project') {
                    sh '''
                        docker compose \
                        --env-file /home/ubuntu/secrets/orbit.env \
                        build
                    '''
                }
            }
        }

        stage('Test') {
            steps {
                echo 'Validating Docker Compose configuration...'

                dir('/home/ubuntu/project/AWS-practice-project') {
                    sh '''
                        docker compose \
                        --env-file /home/ubuntu/secrets/orbit.env \
                        config --quiet

                        docker image ls
                    '''
                }
            }
        }

        stage('Deploy') {
            steps {
                echo 'Deploying application...'

                dir('/home/ubuntu/project/AWS-practice-project') {
                    sh '''
                        docker compose \
                        --env-file /home/ubuntu/secrets/orbit.env \
                        up -d
                    '''

                    sh 'docker compose ps'
                }

                echo 'Application deployed successfully!'
            }
        }
    }
}
